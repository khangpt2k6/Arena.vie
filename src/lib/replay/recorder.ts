/**
 * Records a round while it is played.
 *
 * The page tells it what happened: a prompt, a proposed diff, a decision, a
 * run. Typing is not reported event by event. `sync` is handed the files after
 * every change and works out what moved, so an edit made through the explorer,
 * the terminal or the editor is recorded the same way and none can be missed.
 */
import { apply, baseFiles, fingerprint, merge, patchOf, patchesBetween } from './patch'
import type { AgentKind, Files, Patch, Replay, ReplayEvent } from './types'

/** Typing in one file inside this window is one event, so a replay is not one frame per key. */
const BURST_MS = 4000
/** A gap longer than this is somebody away from the desk, not part of the round. */
const LONGEST_GAP_MS = 5 * 60_000
/** Past this the round goes on unrecorded rather than growing without end. */
export const MAX_EVENTS = 4000
const TEXT_LIMIT = 4000

type Told = ReplayEvent extends infer E ? (E extends { t: number } ? Omit<E, 't'> : never) : never

export function newId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  return [...bytes].map((byte) => (byte % 36).toString(36)).join('')
}

export function freshReplay(slug: string, starter: Files, files: Files, now: number): Replay {
  const base: Record<string, string | null> = {}
  for (const patch of patchesBetween(starter, files)) base[patch.path] = files[patch.path] ?? null
  return { v: 1, id: newId(), slug, starter: fingerprint(starter), startedAt: now, ...(Object.keys(base).length ? { base } : {}), events: [] }
}

/** The files as they stand after every event. */
export function filesAtEnd(replay: Replay, starter: Files): Files {
  let files = baseFiles(starter, replay.base)
  const offers = new Map<string, { patch: Patch; was: string | undefined }>()
  for (const event of replay.events) {
    if (event.k === 'edit') files = apply(files, event.p)
    else if (event.k === 'diff') offers.set(event.id, { patch: event.p, was: files[event.p.path] })
    else if (event.k === 'call' && event.yes) {
      const offer = offers.get(event.id)
      if (offer) files = merge(files, offer.patch, offer.was)
    }
  }
  return files
}

export class Recorder {
  replay: Replay
  /** The files as last seen, which is what the next change is measured against. */
  private files: Files
  private clock: number
  private lastAt: number
  private burst: { path: string; before: string | undefined; startedAt: number } | null = null
  private offers = new Map<string, { patch: Patch; was: string | undefined; shownAt: number }>()
  private readonly changed: (replay: Replay) => void
  private readonly now: () => number

  constructor(replay: Replay, starter: Files, changed: (replay: Replay) => void, now: () => number = Date.now) {
    this.replay = replay
    this.files = filesAtEnd(replay, starter)
    this.changed = changed
    this.now = now
    this.clock = replay.events.at(-1)?.t ?? 0
    this.lastAt = now()
  }

  get full(): boolean {
    return this.replay.events.length >= MAX_EVENTS
  }

  /** Time in the round, with long absences cut down to size. */
  private tick(): number {
    const at = this.now()
    this.clock += Math.min(Math.max(0, at - this.lastAt), LONGEST_GAP_MS)
    this.lastAt = at
    return this.clock
  }

  private push(event: Told): void {
    this.burst = null
    if (this.full) return
    this.replay = { ...this.replay, events: [...this.replay.events, { t: this.tick(), ...event } as ReplayEvent] }
    this.changed(this.replay)
  }

  /** The files after any change the page made. Cheap when nothing moved. */
  sync(next: Files): void {
    if (next === this.files) return
    for (const patch of patchesBetween(this.files, next)) this.typed(patch, next[patch.path])
    this.files = next
  }

  private typed(patch: Patch, after: string | undefined): void {
    const events = this.replay.events
    const last = events.at(-1)
    const burst = this.burst
    if (
      burst &&
      burst.path === patch.path &&
      last?.k === 'edit' &&
      last.p.path === patch.path &&
      this.now() - burst.startedAt < BURST_MS
    ) {
      // Same file, same few seconds: stretch the last edit instead of adding one.
      const whole = patchOf(patch.path, burst.before, after)
      const kept = events.slice(0, -1)
      this.replay = { ...this.replay, events: whole ? [...kept, { t: this.tick(), k: 'edit', p: whole }] : kept }
      if (!whole) this.burst = null
      this.changed(this.replay)
      return
    }
    const before = this.files[patch.path]
    this.push({ k: 'edit', p: patch })
    this.burst = { path: patch.path, before, startedAt: this.now() }
  }

  opened(path: string): void {
    const last = this.replay.events.at(-1)
    if (last?.k === 'open') {
      // Flicking through tabs is one event, the tab they stopped on.
      this.replay = { ...this.replay, events: this.replay.events.slice(0, -1) }
    }
    this.push({ k: 'open', path })
  }

  asked(text: string, to: 'agent' | 'chat'): void {
    this.push({ k: 'ask', text: text.slice(0, TEXT_LIMIT), to })
  }

  said(text: string): void {
    if (text.trim()) this.push({ k: 'say', text: text.slice(0, TEXT_LIMIT) })
  }

  looked(path: string): void {
    this.push({ k: 'look', path })
  }

  /** The diff is on screen. The clock for reading it starts now. */
  proposed(id: string, path: string, after: string, why: string, agent: AgentKind, { take, by }: { take?: string; by?: string } = {}): void {
    const was = this.files[path]
    const patch = patchOf(path, was, after)
    if (!patch) return
    const { by: _last, ...round } = this.replay
    this.replay = { ...round, agent, ...(by ? { by } : {}) }
    this.offers.set(id, { patch, was, shownAt: this.now() })
    this.push({ k: 'diff', id, p: patch, why: why.slice(0, TEXT_LIMIT), ...(take ? { take } : {}) })
  }

  /**
   * The answer to a diff. An accepted one moves the recorder's own files, so
   * the write that follows from the page is not taken for typing.
   */
  decided(id: string, yes: boolean, auto = false): void {
    const offer = this.offers.get(id)
    if (!offer) return
    this.offers.delete(id)
    const ms = Math.max(0, Math.round(this.now() - offer.shownAt))
    this.push({ k: 'call', id, yes, ...(auto ? { auto: 1 as const } : {}), ms: auto ? 0 : ms })
    if (yes) this.files = merge(this.files, offer.patch, offer.was)
  }

  ran(by: 'you' | 'agent', cmd: string, code: number, output: string): void {
    this.push({ k: 'run', by, cmd: cmd.slice(0, 200), code, ...testCounts(output) })
  }

  submitted(passed: number, total: number): void {
    this.push({ k: 'submit', passed, total })
  }

  peeked(): void {
    this.push({ k: 'peek' })
  }
}

/** "2 failed, 9 passed" out of a pytest summary line. */
export function testCounts(output: string): { passed?: number; failed?: number } {
  const summary = output.split('\n').reverse().find((line) => /^=+ .*\bin [\d.]+s =+$/.test(line.trim()))
  if (!summary) return {}
  const passed = /(\d+) passed/.exec(summary)
  const failed = /(\d+) failed/.exec(summary)
  const errors = /(\d+) error/.exec(summary)
  return {
    passed: passed ? Number(passed[1]) : 0,
    failed: (failed ? Number(failed[1]) : 0) + (errors ? Number(errors[1]) : 0),
  }
}
