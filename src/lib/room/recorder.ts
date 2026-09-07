import * as Y from 'yjs'
import { supabase } from '../supabase'

/**
 * Writes the session down so the interviewer can play it back afterwards, and
 * notices the two things worth noticing while it happens.
 *
 * Two streams, deliberately different in shape:
 *
 * The document log is the raw Yjs updates in order. Applying them one after
 * another reconstructs the document at any moment, which is what makes a
 * scrubber possible without storing a snapshot per keystroke. Updates are
 * merged over a few seconds first, because a keystroke is one update and an
 * hour of typing would otherwise be tens of thousands of rows for a replay
 * nobody wants at that granularity.
 *
 * The timeline is discrete events: somebody pasted three hundred characters,
 * somebody ran, the problem changed. These are signals, not evidence. A paste
 * is a fact worth surfacing to an interviewer who can then ask about it; it is
 * not an accusation, and the record says what happened rather than what it
 * means.
 */

/** How long updates are gathered before one row is written. */
const FLUSH_MS = 3000

/**
 * An insert this size arriving as a single edit did not come from typing.
 * Chosen well above an autocomplete acceptance and a bracket pair, and below
 * a realistic paste of a class.
 */
const PASTE_CHARS = 120

function toHex(bytes: Uint8Array): string {
  let hex = ''
  for (const byte of bytes) hex += byte.toString(16).padStart(2, '0')
  return '\\x' + hex
}

export interface EventDetail {
  [key: string]: string | number | boolean | null
}

/** Append one thing that happened. Failures are swallowed: this is a record, not a gate. */
export function recordEvent(
  roomId: string,
  actor: string,
  kind: string,
  detail: EventDetail = {},
): void {
  if (!supabase || !actor) return
  void supabase
    .from('room_events')
    .insert({ room_id: roomId, actor, kind, detail })
    .then(undefined, () => {
      // A room that cannot write its timeline still works.
    })
}

export class SessionRecorder {
  private readonly roomId: string
  private readonly actor: string
  private readonly doc: Y.Doc
  private readonly text: Y.Text

  private pending: Uint8Array[] = []
  private timer: ReturnType<typeof setTimeout> | null = null
  private stopped = false

  constructor(roomId: string, actor: string, doc: Y.Doc, text: Y.Text) {
    this.roomId = roomId
    this.actor = actor
    this.doc = doc
    this.text = text
    this.doc.on('update', this.onUpdate)
    this.text.observe(this.onTextChange)
  }

  destroy(): void {
    // Flush first: the last few seconds of a session are usually the
    // interesting ones.
    this.flush()
    this.stopped = true
    if (this.timer) clearTimeout(this.timer)
    this.doc.off('update', this.onUpdate)
    this.text.unobserve(this.onTextChange)
  }

  private onUpdate = (update: Uint8Array, origin: unknown) => {
    if (this.stopped) return
    // Everything goes in, ours and everyone else's, because the log has to
    // reconstruct the document rather than only our half of it. Two people
    // recording the same room writes each update twice, and Yjs applies a
    // duplicate as a no op, so the replay is still correct.
    void origin
    this.pending.push(update)
    if (this.timer === null) this.timer = setTimeout(this.flush, FLUSH_MS)
  }

  private flush = () => {
    this.timer = null
    if (!this.pending.length || !supabase || !this.actor) return
    const merged =
      this.pending.length === 1 ? this.pending[0] : Y.mergeUpdates(this.pending)
    this.pending = []
    void supabase
      .from('room_doc_log')
      .insert({
        room_id: this.roomId,
        update_bytes: toHex(merged),
        author: this.actor,
      })
      .then(undefined, () => {
        // Losing a slice of the replay is not worth interrupting the session.
      })
  }

  private onTextChange = (event: Y.YTextEvent, transaction: Y.Transaction) => {
    if (this.stopped) return
    // Only what this person did. A peer's paste is their own client's to
    // report, and counting it twice would double every number.
    if (!transaction.local) return

    let inserted = 0
    for (const part of event.changes.delta) {
      if (typeof part.insert === 'string') inserted += part.insert.length
    }
    if (inserted < PASTE_CHARS) return

    recordEvent(this.roomId, this.actor, 'pasted', {
      chars: inserted,
      lines: countLines(event.changes.delta),
    })
  }
}

function countLines(delta: readonly { insert?: unknown }[]): number {
  let lines = 0
  for (const part of delta) {
    if (typeof part.insert === 'string') {
      lines += part.insert.split('\n').length - 1
    }
  }
  return lines + 1
}

// ---- reading it back ------------------------------------------------------

export interface TimelineEntry {
  id: number
  actor: string | null
  kind: string
  detail: Record<string, unknown>
  at: number
}

/** Owner only, enforced by the room_events policy. */
export async function readTimeline(roomId: string): Promise<TimelineEntry[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('room_events')
    .select('id, actor, kind, detail, at')
    .eq('room_id', roomId)
    .order('at', { ascending: true })
    .limit(2000)
  if (error) throw new Error(error.message)
  return (data ?? []).map((row) => ({
    id: row.id as number,
    actor: (row.actor as string | null) ?? null,
    kind: row.kind as string,
    detail: (row.detail as Record<string, unknown>) ?? {},
    at: Date.parse(row.at as string),
  }))
}

export interface ReplayFrame {
  /** The document as it stood after this slice was applied. */
  text: string
  at: number
  author: string | null
}

/**
 * The most frames a replay hands back.
 *
 * Every row still gets applied, because skipping one would corrupt everything
 * after it. What is capped is how many snapshots of the text are kept: a frame
 * holds a whole copy of the document, so a three hour session at one slice
 * every three seconds would be three thousand copies in memory for a scrubber
 * that cannot show that many positions anyway. Past the cap the frames thin
 * out evenly and the last one is always kept, so the end of the session is
 * never the part that gets dropped.
 */
const MAX_FRAMES = 400

/**
 * Rebuilds the states the document passed through.
 *
 * Each row is applied to a fresh document in order, and the text is read after
 * the ones that become frames. That is O(n) applications for n slices, which
 * at one slice every three seconds is a few hundred for an hour long
 * interview.
 */
export async function readReplay(roomId: string): Promise<ReplayFrame[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('room_doc_log')
    .select('id, update_bytes, author, at')
    .eq('room_id', roomId)
    .order('id', { ascending: true })
    .limit(5000)
  if (error) throw new Error(error.message)

  const rows = data ?? []
  const stride = Math.max(1, Math.ceil(rows.length / MAX_FRAMES))

  const doc = new Y.Doc()
  const text = doc.getText('code')
  const frames: ReplayFrame[] = []

  for (const [index, row] of rows.entries()) {
    const bytes = fromHex(row.update_bytes as string)
    if (!bytes) continue
    try {
      Y.applyUpdate(doc, bytes)
    } catch {
      // A corrupt slice should not stop the rest of the replay.
      continue
    }
    const last = index === rows.length - 1
    if (!last && index % stride !== 0) continue
    frames.push({
      text: text.toString(),
      at: Date.parse(row.at as string),
      author: (row.author as string | null) ?? null,
    })
  }

  doc.destroy()
  return frames
}

function fromHex(hex: string): Uint8Array | null {
  const body = hex.startsWith('\\x') ? hex.slice(2) : hex
  if (!body || body.length % 2 !== 0) return null
  const bytes = new Uint8Array(body.length / 2)
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = parseInt(body.substr(index * 2, 2), 16)
  }
  return bytes
}
