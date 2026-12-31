/**
 * A replay cut into moments worth grading: each call on a diff, each stretch
 * of the candidate's own typing, and each submit. A moment knows the files
 * before it, after it, and for a rejected diff the files as they would have
 * been, which is what lets a review say what a "no" saved or cost.
 */
import { fullDiff } from '../review'
import { apply, baseFiles, fingerprint, merge } from './patch'
import type { Files, Replay, ReplayEvent } from './types'

/** A pause this long between edits ends one stretch of typing and starts another. */
const HAND_PAUSE_MS = 60_000

interface MomentBase {
  /** Position in the event list. */
  at: number
  t: number
  /** Which request to the agent this belongs to, 0 before the first. */
  turn: number
  before: Files
  after: Files
}

export interface CallMoment extends MomentBase {
  kind: 'call'
  id: string
  yes: boolean
  auto: boolean
  ms: number
  path: string
  why: string
  take?: string
  /** The one file, as it was when the call was made and with the diff in it. */
  was: string
  offered: string
  isNew: boolean
  /** The whole repository with the diff applied, accepted or not. */
  ifMerged: Files
  /** Lines the diff adds, numbered in `offered`. */
  lines: number[]
  changed: number
}

export interface HandMoment extends MomentBase {
  kind: 'hand'
  /** First event of the stretch. */
  from: number
  paths: string[]
}

export interface SubmitMoment extends MomentBase {
  kind: 'submit'
  passed: number
  total: number
}

export type Moment = CallMoment | HandMoment | SubmitMoment

export interface Timeline {
  start: Files
  end: Files
  moments: Moment[]
  /** What the candidate asked for, by turn. Turn 0 is empty. */
  asks: string[]
}

export function addedLines(was: string, offered: string): { lines: number[]; changed: number } {
  const rows = fullDiff(was, offered)
  const lines: number[] = []
  let changed = 0
  for (const row of rows) {
    if (row.kind === '+') lines.push(row.newLine)
    if (row.kind === '+' || row.kind === '-') changed += 1
  }
  return { lines, changed }
}

export function buildTimeline(replay: Replay, starter: Files): Timeline {
  const start = baseFiles(starter, replay.base)
  let files = start
  let turn = 0
  const asks = ['']
  const moments: Moment[] = []
  const offers = new Map<string, { event: Extract<ReplayEvent, { k: 'diff' }>; was: string | undefined }>()
  let hand: { from: number; at: number; t: number; before: Files; paths: Set<string> } | null = null

  const closeHand = () => {
    if (hand && fingerprint(hand.before) !== fingerprint(files)) {
      moments.push({
        kind: 'hand',
        from: hand.from,
        at: hand.at,
        t: hand.t,
        turn,
        before: hand.before,
        after: files,
        paths: [...hand.paths].sort(),
      })
    }
    hand = null
  }

  replay.events.forEach((event, at) => {
    if (event.k === 'edit') {
      if (hand && event.t - hand.t > HAND_PAUSE_MS) closeHand()
      hand ??= { from: at, at, t: event.t, before: files, paths: new Set() }
      hand.at = at
      hand.t = event.t
      hand.paths.add(event.p.path)
      files = apply(files, event.p)
      return
    }
    // Reading along does not end a stretch of typing. Anything else does.
    if (event.k === 'open' || event.k === 'look' || event.k === 'say') return
    if (event.k === 'diff') {
      offers.set(event.id, { event, was: files[event.p.path] })
      return
    }
    closeHand()
    if (event.k === 'ask') {
      turn += 1
      asks.push(event.text)
    } else if (event.k === 'call') {
      const offer = offers.get(event.id)
      if (!offer) return
      const { path } = offer.event.p
      const ifMerged = merge(files, offer.event.p, offer.was)
      const was = files[path] ?? ''
      const offered = ifMerged[path] ?? ''
      const { lines, changed } = addedLines(was, offered)
      moments.push({
        kind: 'call',
        at,
        t: event.t,
        turn,
        id: event.id,
        yes: event.yes,
        auto: Boolean(event.auto),
        ms: event.ms,
        path,
        why: offer.event.why,
        ...(offer.event.take ? { take: offer.event.take } : {}),
        was,
        offered,
        isNew: !(path in files),
        before: files,
        after: event.yes ? ifMerged : files,
        ifMerged,
        lines,
        changed,
      })
      if (event.yes) files = ifMerged
    } else if (event.k === 'submit') {
      moments.push({ kind: 'submit', at, t: event.t, turn, before: files, after: files, passed: event.passed, total: event.total })
    }
  })
  closeHand()
  return { start, end: files, moments, asks }
}

/** One snapshot to grade, and the lines worth watching while it runs. */
export interface Position {
  key: string
  files: Files
  watch?: Record<string, number[]>
}

export const positionKey = (files: Files, watch?: Record<string, number[]>) =>
  fingerprint(files) + (watch ? '+' + Object.entries(watch).map(([path, lines]) => `${path}:${lines.join(',')}`).join(';') : '')

/**
 * Every distinct snapshot the review needs, in the order they happened. A diff
 * is graded as if merged with its own lines watched, whichever way the call went.
 */
export function positionsOf(timeline: Timeline): Position[] {
  const found = new Map<string, Position>()
  const want = (files: Files, watch?: Record<string, number[]>) => {
    const key = positionKey(files, watch)
    if (!found.has(key)) found.set(key, { key, files, ...(watch ? { watch } : {}) })
  }
  want(timeline.start)
  for (const moment of timeline.moments) {
    if (moment.kind === 'call') want(moment.ifMerged, watchOf(moment))
    if (moment.kind !== 'call' || moment.yes) want(moment.after)
  }
  // Grading with a watch gives everything grading without one does, so a merged
  // diff needs one run, not two.
  for (const moment of timeline.moments) {
    if (moment.kind === 'call' && moment.yes) found.delete(positionKey(moment.after))
  }
  // A diff that only takes lines out has none to watch, so the plain run is the one it needs.
  for (const moment of timeline.moments) {
    if (moment.kind === 'call' && !watchOf(moment)) want(moment.ifMerged)
  }
  want(timeline.start)
  return [...found.values()]
}

export function watchOf(call: CallMoment): Record<string, number[]> | undefined {
  return call.path.endsWith('.py') && call.lines.length ? { [call.path]: call.lines } : undefined
}

/** `judge/test_grading.py::test_stage2_ship_takes_stock` is a Stage 2 test. */
export function stageOf(node: string): number {
  const match = /::(?:\w+::)?test_stage(\d+)_/.exec(node)
  return match ? Number(match[1]) : 0
}

export function testLabel(node: string): string {
  return node
    .replace(/^.*::/, '')
    .replace(/^test_(stage\d+_)?/, '')
    .replace(/_/g, ' ')
}
