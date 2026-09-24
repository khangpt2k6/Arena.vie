import * as Y from 'yjs'
import type { Awareness } from 'y-protocols/awareness'
import {
  applyAwarenessUpdate,
  encodeAwarenessUpdate,
  removeAwarenessStates,
} from 'y-protocols/awareness'
import type { RealtimeChannel } from '@supabase/supabase-js'

/**
 * Carries a Yjs document over a Supabase Realtime broadcast channel.
 *
 * Yjs is a CRDT, so it does not need a server to decide who wins: two people
 * typing in the same place produce updates that merge to the same document
 * whichever order they arrive in. All this provider has to do is move opaque
 * byte strings between peers, which is exactly what broadcast is for.
 *
 * Broadcast payloads are JSON, so every update is base64 on the wire.
 */

type Message =
  /** I am new here. This is what I already have; send me the rest. */
  | { t: 'sync1'; v: string; from: string }
  /** Here is what you were missing. */
  | { t: 'sync2'; u: string; to: string }
  /** A change I just made. */
  | { t: 'upd'; u: string }
  /** Cursor and selection. */
  | { t: 'aw'; u: string }
  /** One slice of a message too big to broadcast whole. */
  | { t: 'part'; id: string; i: number; n: number; d: string }

const EVENT = 'ydoc'

/**
 * Typing produces one Yjs update per keystroke. Sending each one is both
 * wasteful and, against Realtime's per client message ceiling, the thing that
 * makes a room feel laggy. Buffering for a frame or two and merging turns a
 * burst of typing into a single message, and 25 ms is short enough that the
 * delay is below what anyone notices.
 */
const UPDATE_FLUSH_MS = 25

/** Cursor moves matter less than text, so they get a longer window. */
const AWARENESS_FLUSH_MS = 60

/**
 * Realtime refuses a broadcast over 256 KB on the free plan. Code never gets
 * near that, but the catch-up a late joiner is sent carries the whole board,
 * and a board of freehand strokes can. Anything longer than this, as JSON, is
 * sent in slices and put back together on arrival. It leaves headroom for the
 * envelope Realtime wraps round every payload.
 */
const CHUNK_CHARS = 180_000

/** A message whose slices stopped arriving is dropped after this long. */
const PART_TTL_MS = 60_000

function encode(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

function decode(text: string): Uint8Array {
  const binary = atob(text)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  return bytes
}

export class SupabaseYProvider {
  private readonly doc: Y.Doc
  private readonly awareness: Awareness
  private readonly channel: RealtimeChannel
  /** Distinguishes our own id in a sync handshake from a peer's. */
  private readonly self: string
  private stopped = false

  /** Local updates waiting to be merged into one message. */
  private pending: Uint8Array[] = []
  private flushTimer: ReturnType<typeof setTimeout> | null = null
  private awarenessDirty = new Set<number>()
  /** Slices of oversized messages, by message id, until the last one lands. */
  private parts = new Map<string, { slices: string[]; got: number; at: number }>()
  private awarenessTimer: ReturnType<typeof setTimeout> | null = null

  constructor(doc: Y.Doc, awareness: Awareness, channel: RealtimeChannel, self: string) {
    this.doc = doc
    this.awareness = awareness
    this.channel = channel
    this.self = self

    this.doc.on('update', this.onLocalUpdate)
    this.awareness.on('update', this.onAwarenessUpdate)
    this.channel.on('broadcast', { event: EVENT }, ({ payload }) => {
      this.onMessage(payload as Message)
    })

    window.addEventListener('beforeunload', this.onUnload)
  }

  /** Ask the room for anything we do not have. Call once the channel joins. */
  announce(): void {
    void this.send({
      t: 'sync1',
      v: encode(Y.encodeStateVector(this.doc)),
      from: this.self,
    })
    // Broadcast our own cursor so peers already here can draw it.
    void this.send({
      t: 'aw',
      u: encode(encodeAwarenessUpdate(this.awareness, [this.doc.clientID])),
    })
  }

  destroy(): void {
    // Flush first, so the last keystrokes before a navigation are not lost.
    this.flush()
    this.stopped = true
    if (this.flushTimer) clearTimeout(this.flushTimer)
    if (this.awarenessTimer) clearTimeout(this.awarenessTimer)
    window.removeEventListener('beforeunload', this.onUnload)
    this.doc.off('update', this.onLocalUpdate)
    this.awareness.off('update', this.onAwarenessUpdate)
    removeAwarenessStates(this.awareness, [this.doc.clientID], 'destroy')
  }

  private send(message: Message): Promise<unknown> {
    if (this.stopped) return Promise.resolve(null)
    const json = JSON.stringify(message)
    if (json.length <= CHUNK_CHARS) {
      return this.channel.send({ type: 'broadcast', event: EVENT, payload: message })
    }
    const id = `${this.self}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
    const n = Math.ceil(json.length / CHUNK_CHARS)
    const sent: Promise<unknown>[] = []
    for (let i = 0; i < n; i += 1) {
      const d = json.slice(i * CHUNK_CHARS, (i + 1) * CHUNK_CHARS)
      const part: Message = { t: 'part', id, i, n, d }
      sent.push(this.channel.send({ type: 'broadcast', event: EVENT, payload: part }))
    }
    return Promise.all(sent)
  }

  /** Holds a slice, and hands the whole message on once every slice is in. */
  private receivePart(part: Extract<Message, { t: 'part' }>): void {
    const now = Date.now()
    for (const [key, held] of this.parts) {
      if (now - held.at > PART_TTL_MS) this.parts.delete(key)
    }
    const held = this.parts.get(part.id) ?? { slices: new Array<string>(part.n), got: 0, at: now }
    if (held.slices[part.i] === undefined) {
      held.slices[part.i] = part.d
      held.got += 1
    }
    this.parts.set(part.id, held)
    if (held.got < part.n) return
    this.parts.delete(part.id)
    try {
      this.onMessage(JSON.parse(held.slices.join('')) as Message)
    } catch {
      // A garbled message is the same as a lost one: the next sync repairs it.
    }
  }

  private onUnload = () => {
    // Tell the room our cursor is gone before the tab dies, so a ghost caret
    // does not sit in the document until the presence timeout.
    removeAwarenessStates(this.awareness, [this.doc.clientID], 'unload')
  }

  private flush = () => {
    this.flushTimer = null
    if (!this.pending.length) return
    // mergeUpdates produces one update with the same effect as applying the
    // whole batch in order, so a peer sees exactly what was typed.
    const merged = this.pending.length === 1 ? this.pending[0] : Y.mergeUpdates(this.pending)
    this.pending = []
    void this.send({ t: 'upd', u: encode(merged) })
  }

  private onLocalUpdate = (update: Uint8Array, origin: unknown) => {
    // An update we applied from a peer must not be sent straight back.
    if (origin === this) return
    this.pending.push(update)
    if (this.flushTimer === null) {
      this.flushTimer = setTimeout(this.flush, UPDATE_FLUSH_MS)
    }
  }

  private flushAwareness = () => {
    this.awarenessTimer = null
    if (!this.awarenessDirty.size) return
    const changed = [...this.awarenessDirty]
    this.awarenessDirty.clear()
    void this.send({ t: 'aw', u: encode(encodeAwarenessUpdate(this.awareness, changed)) })
  }

  private onAwarenessUpdate = (
    { added, updated, removed }: { added: number[]; updated: number[]; removed: number[] },
    origin: unknown,
  ) => {
    if (origin === this) return
    for (const client of [...added, ...updated, ...removed]) this.awarenessDirty.add(client)
    if (!this.awarenessDirty.size) return
    if (this.awarenessTimer === null) {
      this.awarenessTimer = setTimeout(this.flushAwareness, AWARENESS_FLUSH_MS)
    }
  }

  private onMessage(message: Message): void {
    if (this.stopped || !message) return

    switch (message.t) {
      case 'sync1': {
        // Somebody arrived. Everyone who has the document answers, and Yjs
        // discards the duplicates, which is cheaper than electing one peer.
        if (message.from === this.self) return
        const missing = Y.encodeStateAsUpdate(this.doc, decode(message.v))
        void this.send({ t: 'sync2', u: encode(missing), to: message.from })
        return
      }
      case 'sync2': {
        if (message.to !== this.self) return
        Y.applyUpdate(this.doc, decode(message.u), this)
        return
      }
      case 'upd': {
        Y.applyUpdate(this.doc, decode(message.u), this)
        return
      }
      case 'aw': {
        applyAwarenessUpdate(this.awareness, decode(message.u), this)
        return
      }
      case 'part': {
        this.receivePart(message)
        return
      }
    }
  }
}
