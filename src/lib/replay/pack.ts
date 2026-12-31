/**
 * A round small enough to travel in a link.
 *
 * Rook's diffs are not sent, only which ones they were: the script writes them
 * again on the other side. What the agent said and read is left out, since a
 * review never shows it. What is left is deflated and goes after the # of the
 * address, so it never reaches a server.
 *
 * Everything read back comes from a stranger, so nothing is taken as given.
 */
import { applyEdits } from '../rook/edits'
import type { RookScript, RookTake } from '../rook/types'
import { apply, baseFiles, fingerprint, merge, patchOf } from './patch'
import type { Files, Patch, Replay, ReplayEvent } from './types'

/** Longest link worth making. Browsers take more, chat apps cut it off. */
export const LONGEST_LINK = 7000
const MAX_TEXT = 200_000
const MAX_UNPACKED = 2_000_000
const MAX_EVENTS = 4000

type Json = null | number | string | Json[] | { [key: string]: Json }

const toUrl = (bytes: Uint8Array) => {
  let text = ''
  for (const byte of bytes) text += String.fromCharCode(byte)
  return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const fromUrl = (text: string) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (char) => char.charCodeAt(0))

async function pump(bytes: Uint8Array, through: CompressionStream | DecompressionStream, limit = Infinity): Promise<Uint8Array> {
  const reader = new Blob([bytes as BlobPart]).stream().pipeThrough(through as unknown as ReadableWritablePair<Uint8Array, Uint8Array>).getReader()
  const parts: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.length
    // A few bytes can unpack into gigabytes. Stop long before that.
    if (size > limit) {
      void reader.cancel()
      throw new Error('too large')
    }
    parts.push(value)
  }
  const whole = new Uint8Array(size)
  let at = 0
  for (const part of parts) {
    whole.set(part, at)
    at += part.length
  }
  return whole
}

const takesOf = (script: RookScript | null) => new Map((script?.stages ?? []).flatMap((stage) => stage.steps.flatMap((step) => step.takes.map((take) => [take.id, take] as const))))

function written(take: RookTake | undefined, files: Files): Patch | null {
  if (!take) return null
  const text = applyEdits(files[take.path], take.edits)
  return text === null ? null : patchOf(take.path, files[take.path], text)
}

/** Walks a recording with the files as they stood, the way every reader of it has to. */
function walker(start: Files) {
  let files = start
  const offers = new Map<string, { patch: Patch; was: string | undefined }>()
  return {
    now: () => files,
    pass(event: ReplayEvent) {
      if (event.k === 'edit') files = apply(files, event.p)
      else if (event.k === 'diff') offers.set(event.id, { patch: event.p, was: files[event.p.path] })
      else if (event.k === 'call' && event.yes) {
        const offer = offers.get(event.id)
        if (offer) files = merge(files, offer.patch, offer.was)
      }
    },
  }
}

const EDIT = 0
const OPEN = 1
const ASK = 2
const DIFF = 3
const CALL = 4
const RUN = 5
const SUBMIT = 6
const PEEK = 7

/** The edits a link carries by name only. */
const namesIn = (rows: unknown[]) => rows.flatMap((row) => (Array.isArray(row) && row[0] === DIFF && row.length === 3 ? [String(row[2])] : []))

/** Tells whether those edits are still what they were. What Rook says about them may change without breaking a link. */
const editsKey = (names: string[], takes: ReadonlyMap<string, RookTake>) =>
  names.length ? fingerprint({ edits: JSON.stringify(names.map((name) => [takes.get(name)?.path, takes.get(name)?.edits])) }) : ''

export async function pack(replay: Replay, starter: Files, script: RookScript | null): Promise<string> {
  const takes = takesOf(script)
  const paths: string[] = []
  const pathId = (path: string) => {
    if (!paths.includes(path)) paths.push(path)
    return paths.indexOf(path)
  }
  const patchRow = (patch: Patch): Json[] => [pathId(patch.path), patch.at, patch.del, patch.ins, patch.born ? 1 : patch.gone ? 2 : 0]
  const ids = new Map<string, number>()
  const walk = walker(baseFiles(starter, replay.base))
  const rows: Json[] = []
  let clock = 0
  for (const event of replay.events) {
    const t = Math.round(event.t / 100)
    const row = (...rest: Json[]) => {
      rows.push([rest[0], t - clock, ...rest.slice(1)])
      clock = t
    }
    if (event.k === 'edit') row(EDIT, ...patchRow(event.p))
    else if (event.k === 'open') row(OPEN, pathId(event.path))
    else if (event.k === 'ask') row(ASK, event.text, event.to === 'agent' ? 1 : 0)
    else if (event.k === 'diff') {
      ids.set(event.id, ids.size)
      const again = written(event.take ? takes.get(event.take) : undefined, walk.now())
      const same = again !== null && JSON.stringify(again) === JSON.stringify(event.p)
      if (same) row(DIFF, event.take!)
      else row(DIFF, event.take ?? '', event.why, ...patchRow(event.p))
    } else if (event.k === 'call') row(CALL, ids.get(event.id) ?? -1, event.yes ? 1 : 0, event.auto ? 1 : 0, Math.round(event.ms / 100))
    else if (event.k === 'run' && event.by === 'you') row(RUN, event.cmd, event.code, event.passed ?? -1, event.failed ?? -1)
    else if (event.k === 'submit') row(SUBMIT, event.passed, event.total)
    else if (event.k === 'peek') row(PEEK)
    walk.pass(event)
  }
  const packed: Json = {
    v: 1,
    i: replay.id,
    s: replay.slug,
    f: replay.starter,
    a: replay.agent === 'rook' ? 1 : replay.agent === 'live' ? 2 : 0,
    ...(replay.by ? { w: replay.by } : {}),
    k: editsKey(namesIn(rows), takes),
    p: paths,
    e: rows,
    ...(replay.base ? { b: replay.base } : {}),
    ...(replay.quiz?.length ? { q: replay.quiz.map((entry) => entry.picked) } : {}),
  }
  return toUrl(await pump(new TextEncoder().encode(JSON.stringify(packed)), new CompressionStream('deflate-raw')))
}

// ------------------------------------------------------------ reading back

class Broken extends Error {}

const need = (ok: boolean) => {
  if (!ok) throw new Broken('not a round')
}
const text = (value: unknown, max = 4000): string => {
  need(typeof value === 'string' && value.length <= max)
  return value as string
}
const count = (value: unknown, min = 0, max = 1e9): number => {
  need(typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max)
  return value as number
}
const list = (value: unknown, max: number): unknown[] => {
  need(Array.isArray(value) && value.length <= max)
  return value as unknown[]
}
/** A path inside the repository. Nothing that climbs out of it, and nothing under the graders' own folder. */
const inside = (value: unknown): string => {
  const path = text(value, 200)
  need(/^[\w.-]+(\/[\w.-]+)*$/.test(path) && !path.split('/').some((part) => part === '..' || part === '.') && !path.startsWith('judge/'))
  return path
}

export interface Unpacked {
  replay: Replay
  /** The answers the player gave. The questions are worked out again, so these are matched up by order. */
  picks: string[]
}

/** The part of a link that says which round it is, read before its script is loaded. */
export async function peekLink(data: string): Promise<{ slug: string; raw: unknown }> {
  need(data.length > 0 && data.length <= MAX_TEXT && /^[\w-]+$/.test(data))
  const raw: unknown = JSON.parse(new TextDecoder().decode(await pump(fromUrl(data), new DecompressionStream('deflate-raw'), MAX_UNPACKED)))
  need(typeof raw === 'object' && raw !== null && (raw as { v?: unknown }).v === 1)
  const slug = text((raw as { s?: unknown }).s, 80)
  need(/^[\w-]+$/.test(slug))
  return { slug, raw }
}

/** Whether the repository and the edits in a link are still the ones it was played on. */
export function isCurrent(raw: unknown, starter: Files, script: RookScript | null): boolean {
  const { e, f, k } = raw as Record<string, unknown>
  return f === fingerprint(starter) && k === editsKey(namesIn(list(e, MAX_EVENTS)), takesOf(script))
}

export function unpack(raw: unknown, starter: Files, script: RookScript | null): Unpacked {
  const packed = raw as Record<string, unknown>
  const takes = takesOf(script)
  const paths = list(packed.p, 200).map(inside)
  const pathAt = (value: unknown) => paths[count(value, 0, Math.max(0, paths.length - 1))]
  const patchAt = (row: unknown[], from: number): Patch => {
    const flag = count(row[from + 4], 0, 2)
    const path = pathAt(row[from])
    need(path !== undefined)
    return { path, at: count(row[from + 1]), del: count(row[from + 2]), ins: text(row[from + 3], MAX_TEXT), ...(flag === 1 ? { born: 1 as const } : flag === 2 ? { gone: 1 as const } : {}) }
  }
  let base: Record<string, string | null> | undefined
  if (packed.b !== undefined) {
    need(typeof packed.b === 'object' && packed.b !== null && !Array.isArray(packed.b))
    base = {}
    for (const [path, value] of Object.entries(packed.b as Record<string, unknown>).slice(0, 200)) base[inside(path)] = value === null ? null : text(value, MAX_TEXT)
  }
  const walk = walker(baseFiles(starter, base))
  const events: ReplayEvent[] = []
  let t = 0
  let diffs = 0
  for (const entry of list(packed.e, MAX_EVENTS)) {
    const row = list(entry, 9)
    t += count(row[1], 0, 1e7) * 100
    let event: ReplayEvent
    switch (row[0]) {
      case EDIT:
        event = { t, k: 'edit', p: patchAt(row, 2) }
        break
      case OPEN:
        event = { t, k: 'open', path: pathAt(row[2]) }
        break
      case ASK:
        event = { t, k: 'ask', text: text(row[2]), to: row[3] === 1 ? 'agent' : 'chat' }
        break
      case DIFF: {
        const name = text(row[2], 60)
        const take = takes.get(name)
        const p = row.length > 3 ? patchAt(row, 4) : written(take, walk.now())
        need(p !== null)
        event = { t, k: 'diff', id: `d${diffs}`, p: p!, why: row.length > 3 ? text(row[3]) : take!.why, ...(take ? { take: name } : {}) }
        diffs += 1
        break
      }
      case CALL:
        event = { t, k: 'call', id: `d${count(row[2], 0, Math.max(0, diffs - 1))}`, yes: row[3] === 1, ...(row[4] === 1 ? { auto: 1 as const } : {}), ms: count(row[5]) * 100 }
        break
      case RUN:
        event = { t, k: 'run', by: 'you', cmd: text(row[2], 200), code: count(row[3], -1), ...(count(row[4], -1) >= 0 ? { passed: count(row[4]), failed: count(row[5]) } : {}) }
        break
      case SUBMIT:
        event = { t, k: 'submit', passed: count(row[2]), total: count(row[3]) }
        break
      case PEEK:
        event = { t, k: 'peek' }
        break
      default:
        throw new Broken('not a round')
    }
    walk.pass(event)
    events.push(event)
  }
  const agent = count(packed.a, 0, 2)
  return {
    replay: {
      v: 1,
      id: text(packed.i, 40),
      slug: text(packed.s, 80),
      starter: text(packed.f, 40),
      startedAt: 0,
      ...(agent ? { agent: agent === 1 ? ('rook' as const) : ('live' as const) } : {}),
      ...(agent === 2 && packed.w !== undefined ? { by: text(packed.w, 40) } : {}),
      ...(base ? { base } : {}),
      events,
    },
    picks: packed.q === undefined ? [] : list(packed.q, 10).map((pick) => text(pick, 500)),
  }
}
