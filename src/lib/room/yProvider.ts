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

const EVENT = 'ydoc'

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
    this.stopped = true
    window.removeEventListener('beforeunload', this.onUnload)
    this.doc.off('update', this.onLocalUpdate)
    this.awareness.off('update', this.onAwarenessUpdate)
    removeAwarenessStates(this.awareness, [this.doc.clientID], 'destroy')
  }

  private send(message: Message): Promise<unknown> {
    if (this.stopped) return Promise.resolve(null)
    return this.channel.send({ type: 'broadcast', event: EVENT, payload: message })
  }

  private onUnload = () => {
    // Tell the room our cursor is gone before the tab dies, so a ghost caret
    // does not sit in the document until the presence timeout.
    removeAwarenessStates(this.awareness, [this.doc.clientID], 'unload')
  }

  private onLocalUpdate = (update: Uint8Array, origin: unknown) => {
    // An update we applied from a peer must not be sent straight back.
    if (origin === this) return
    void this.send({ t: 'upd', u: encode(update) })
  }

  private onAwarenessUpdate = (
    { added, updated, removed }: { added: number[]; updated: number[]; removed: number[] },
    origin: unknown,
  ) => {
    if (origin === this) return
    const changed = [...added, ...updated, ...removed]
    if (!changed.length) return
    void this.send({ t: 'aw', u: encode(encodeAwarenessUpdate(this.awareness, changed)) })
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
    }
  }
}
