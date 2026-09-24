import { useCallback, useSyncExternalStore } from 'react'
import type * as Y from 'yjs'

/**
 * Which surface the room is looking at: the code or the system design board.
 *
 * Shared through the room's Y.Doc rather than kept per seat, because an
 * interview moves together. "Let's sketch it" should put everyone on the
 * board, the way turning to a whiteboard does in a room.
 *
 * Kept apart from the board itself so the room page can read and set it
 * without loading Excalidraw.
 */
export type RoomView = 'code' | 'board'

/** The Y.Map the board's elements live in. */
export const BOARD_KEY = 'board'
const META_KEY = 'room'
const VIEW_FIELD = 'view'

function read(doc: Y.Doc | null): RoomView {
  return doc?.getMap(META_KEY).get(VIEW_FIELD) === 'board' ? 'board' : 'code'
}

export function useRoomView(doc: Y.Doc | null): [RoomView, (next: RoomView) => void] {
  const subscribe = useCallback(
    (notify: () => void) => {
      if (!doc) return () => {}
      const meta = doc.getMap(META_KEY)
      meta.observe(notify)
      return () => meta.unobserve(notify)
    },
    [doc],
  )
  const view = useSyncExternalStore(subscribe, () => read(doc))
  const set = useCallback(
    (next: RoomView) => {
      if (doc && read(doc) !== next) doc.getMap(META_KEY).set(VIEW_FIELD, next)
    },
    [doc],
  )
  return [view, set]
}
