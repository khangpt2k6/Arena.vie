import { useEffect, useRef, useState } from 'react'
import * as Y from 'yjs'
import { Awareness } from 'y-protocols/awareness'
import type { RealtimeChannel } from '@supabase/supabase-js'
import { supabase } from '../supabase'
import { SupabaseYProvider } from './yProvider'
import { readMessages, readRoom, saveDoc } from './api'
import type { RoomMessage } from './api'
import { SessionRecorder, recordEvent } from './recorder'

export interface Peer {
  userId: string
  displayName: string
  role: 'owner' | 'guest'
  colour: string
  /** Our own row, so the roster can mark it. */
  isSelf: boolean
}

export interface RoomSession {
  status: 'connecting' | 'live' | 'error' | 'closed'
  detail?: string
  code: string
  title: string
  problemSlug: string | null
  peers: Peer[]
  messages: RoomMessage[]
  /** The shared document, handed to Monaco by the editor component. */
  text: Y.Text | null
  awareness: Awareness | null
  channel: RealtimeChannel | null
}

/**
 * Five colours, so four people always get distinct carets and the fifth slot
 * is there in case a stale presence entry lingers for a moment.
 */
const COLOURS = ['#f97316', '#2563eb', '#16a34a', '#db2777', '#7c3aed']

const SAVE_DELAY_MS = 4000

function hexToBytes(hex: string): Uint8Array | null {
  // PostgREST hands bytea back as \x followed by hex digits.
  const body = hex.startsWith('\\x') ? hex.slice(2) : hex
  if (!body || body.length % 2 !== 0) return null
  const bytes = new Uint8Array(body.length / 2)
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = parseInt(body.substr(index * 2, 2), 16)
  }
  return bytes
}

function bytesToHex(bytes: Uint8Array): string {
  let hex = ''
  for (const byte of bytes) hex += byte.toString(16).padStart(2, '0')
  return '\\x' + hex
}

interface Options {
  roomId: string
  userId: string
  displayName: string
  role: 'owner' | 'guest'
}

export function useRoomSession({ roomId, userId, displayName, role }: Options): RoomSession {
  const [session, setSession] = useState<RoomSession>({
    status: 'connecting',
    code: '',
    title: '',
    problemSlug: null,
    peers: [],
    messages: [],
    text: null,
    awareness: null,
    channel: null,
  })

  // The document and the channel outlive a render, and must not be rebuilt by
  // one, so they live in refs and are created exactly once per room.
  const docRef = useRef<Y.Doc | null>(null)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (!supabase) {
      setSession((prior) => ({ ...prior, status: 'error', detail: 'No Supabase credentials.' }))
      return
    }
    // Captured so the cleanup closure keeps the non null type.
    const api = supabase
    let cancelled = false

    const doc = new Y.Doc()
    docRef.current = doc
    const text = doc.getText('code')
    const awareness = new Awareness(doc)

    // `private` is the flag that makes Realtime run the policies on
    // realtime.messages at all. Without it the channel is public: the anon key
    // ships in this bundle, so anyone at all could subscribe to room:<uuid>
    // and broadcast into the document, no account and no seat required. The
    // room code, the seat table and every policy in the schema were beside the
    // point while this said otherwise.
    const channel = api.channel(`room:${roomId}`, {
      config: { private: true, presence: { key: userId } },
    })
    const provider = new SupabaseYProvider(doc, awareness, channel, userId)

    const patch = (next: Partial<RoomSession>) => {
      if (!cancelled) setSession((prior) => ({ ...prior, ...next }))
    }

    const readRoster = () => {
      const raw = channel.presenceState<{
        user_id: string
        display_name: string
        role: 'owner' | 'guest'
      }>()
      const seen = new Map<
        string,
        { user_id: string; display_name: string; role: 'owner' | 'guest' }
      >()
      // Presence keys are user ids, so two tabs from one person collapse into
      // one seat rather than looking like two people.
      for (const entries of Object.values(raw)) {
        for (const entry of entries) {
          if (!seen.has(entry.user_id)) seen.set(entry.user_id, entry)
        }
      }

      // Colours are keyed off the sorted user ids, not the order presence
      // happened to arrive in. Every client sorts the same list the same way,
      // so a caret drawn from a peer's own awareness state is the same colour
      // as the avatar that peer's neighbour sees. Assigning by arrival order
      // made those two disagree, because arrival order differs per client.
      const ids = [...seen.keys()].sort()
      const peers: Peer[] = ids.map((id, index) => {
        const entry = seen.get(id) as { display_name: string; role: 'owner' | 'guest' }
        return {
          userId: id,
          displayName: entry.display_name,
          role: entry.role,
          colour: COLOURS[index % COLOURS.length],
          isSelf: id === userId,
        }
      })
      patch({ peers })

      // The caret colour has to match the roster, so it is set from here.
      const mine = peers.find((peer) => peer.isSelf)
      awareness.setLocalStateField('user', {
        name: displayName,
        colour: mine?.colour ?? COLOURS[0],
      })
    }

    // The snapshot must never be written before the stored one has been read
    // back and applied. Without this guard the cleanup below writes an empty
    // document: React's StrictMode runs and discards the first effect, and
    // that discarded run's doc is still empty because readRoom has not
    // returned. Measured on a live room, doc_state went from a real 108 byte
    // update to a 2 byte empty one, and the room came back blank whenever the
    // discarded run's write landed last. The same race exists in production
    // for any owner whose tab closes before the first read finishes.
    let seeded = false
    // Written to only once seeding is done, for the same reason: a replay slice
    // carrying the snapshot we just applied is noise, and Yjs would treat it as
    // a duplicate on the way back anyway.
    let recorder: SessionRecorder | null = null

    const scheduleSave = () => {
      // Only the owner may write the room row, and a snapshot every few
      // seconds is enough: this is a fallback for everyone disconnecting, not
      // the live transport.
      if (role !== 'owner' || !seeded) return
      if (saveTimer.current) clearTimeout(saveTimer.current)
      saveTimer.current = setTimeout(() => {
        void saveDoc(roomId, bytesToHex(Y.encodeStateAsUpdate(doc))).catch(() => {
          // A failed snapshot costs nothing: the live document is unaffected.
        })
      }, SAVE_DELAY_MS)
    }

    doc.on('update', scheduleSave)

    channel
      .on('presence', { event: 'sync' }, readRoster)
      .on('presence', { event: 'join' }, readRoster)
      .on('presence', { event: 'leave' }, readRoster)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'room_messages', filter: `room_id=eq.${roomId}` },
        (change) => {
          const row = change.new as { id: number; user_id: string; body: string; sent_at: string }
          if (cancelled) return
          // The sender also receives its own insert, and the initial history
          // read can overlap the first few events, so drop anything already held.
          setSession((prior) =>
            prior.messages.some((message) => message.id === row.id)
              ? prior
              : {
                  ...prior,
                  messages: [
                    ...prior.messages,
                    {
                      id: row.id,
                      userId: row.user_id,
                      body: row.body,
                      sentAt: Date.parse(row.sent_at),
                    },
                  ],
                },
          )
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'rooms', filter: `id=eq.${roomId}` },
        (change) => {
          const row = change.new as { problem_slug: string | null; closed_at: string | null }
          patch({
            problemSlug: row.problem_slug,
            ...(row.closed_at ? { status: 'closed' as const } : {}),
          })
        },
      )

    void (async () => {
      try {
        const [room, history] = await Promise.all([readRoom(roomId), readMessages(roomId)])
        if (cancelled) return
        if (!room) {
          patch({ status: 'error', detail: 'That room is not available.' })
          return
        }
        // Seed the document from the snapshot before joining, so an empty room
        // comes back with its code rather than blank. A peer who is already
        // here will send anything newer during the sync handshake.
        if (room.docState) {
          const bytes = hexToBytes(room.docState)
          if (bytes && bytes.length) Y.applyUpdate(doc, bytes, provider)
        }
        // From here the document either holds what was stored or is genuinely
        // empty, so saving it can no longer destroy anything.
        seeded = true
        // From here every edit anyone makes is written down, which is what the
        // replay scrubber walks afterwards. Each client logs the updates it
        // sees, so two people in a room write the same update twice and Yjs
        // discards the second on replay.
        recorder = new SessionRecorder(roomId, userId, doc, text)
        recordEvent(roomId, userId, 'joined', { name: displayName, role })
        patch({
          code: room.code,
          title: room.title,
          problemSlug: room.problemSlug,
          messages: history,
          text,
          awareness,
          channel,
          status: room.closedAt ? 'closed' : 'connecting',
        })

        // A private channel is authorised against the access token the socket
        // is holding, not the one the REST calls use. Handing it the current
        // token before subscribing is what stops a valid session being turned
        // away, and what makes a revoked one stop working.
        await api.realtime.setAuth()
        if (cancelled) return

        channel.subscribe((state) => {
          if (cancelled) return
          if (state === 'SUBSCRIBED') {
            void channel.track({ user_id: userId, display_name: displayName, role })
            provider.announce()
            patch({ status: 'live' })
          } else if (state === 'CHANNEL_ERROR' || state === 'TIMED_OUT') {
            patch({ status: 'error', detail: 'Lost the room connection.' })
          }
        })
      } catch (error) {
        patch({ status: 'error', detail: (error as Error).message })
      }
    })()

    return () => {
      cancelled = true
      if (saveTimer.current) clearTimeout(saveTimer.current)
      doc.off('update', scheduleSave)
      // One last snapshot on the way out, so a closing tab does not lose the
      // few seconds since the last debounce.
      if (role === 'owner' && seeded) {
        void saveDoc(roomId, bytesToHex(Y.encodeStateAsUpdate(doc))).catch(() => {})
      }
      // Before the provider goes, so the last few seconds of typing reach the
      // log rather than dying with the tab.
      recorder?.destroy()
      provider.destroy()
      void api.removeChannel(channel)
      awareness.destroy()
      doc.destroy()
      docRef.current = null
    }
  }, [roomId, userId, displayName, role])

  return session
}
