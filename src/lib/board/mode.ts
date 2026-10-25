import { useCallback, useSyncExternalStore } from 'react'
import type * as Y from 'yjs'

/**
 * What kind of interview the room is running: a coding round or a system
 * design round.
 *
 * The interviewer picks it when opening the room, and can change it from the
 * band for an interview that has both rounds. It decides the whole layout,
 * not a tab inside the editor: a coding round is the statement, the editor
 * and the console, a design round is the board and nothing competing with it.
 *
 * Kept in the room's Y.Doc so every seat follows it live and it survives in
 * the owner's snapshot, with no column to add on the server. Kept apart from
 * the board so the room page can read it without loading Excalidraw.
 */
export type RoomMode = 'coding' | 'design'

/** The Y.Map the board's elements live in. */
export const BOARD_KEY = 'board'
/** The room's settings map, shared with the proctoring choice. */
export const META_KEY = 'room'
const MODE_FIELD = 'mode'
/** An earlier build stored a per-surface view instead. Read, never written. */
const LEGACY_VIEW_FIELD = 'view'

/** The query parameter the lobby opens a room with, read once by the owner. */
export const MODE_PARAM = 'mode'

export function readMode(doc: Y.Doc | null): RoomMode {
  const meta = doc?.getMap(META_KEY)
  const mode = meta?.get(MODE_FIELD)
  if (mode === 'coding' || mode === 'design') return mode
  return meta?.get(LEGACY_VIEW_FIELD) === 'board' ? 'design' : 'coding'
}

/** Whether anybody has set the mode yet. The lobby's choice only fills an empty room. */
export function hasMode(doc: Y.Doc): boolean {
  return doc.getMap(META_KEY).has(MODE_FIELD)
}

export function isRoomMode(value: unknown): value is RoomMode {
  return value === 'coding' || value === 'design'
}

export function useRoomMode(doc: Y.Doc | null): [RoomMode, (next: RoomMode) => void] {
  const subscribe = useCallback(
    (notify: () => void) => {
      if (!doc) return () => {}
      const meta = doc.getMap(META_KEY)
      meta.observe(notify)
      return () => meta.unobserve(notify)
    },
    [doc],
  )
  const mode = useSyncExternalStore(subscribe, () => readMode(doc))
  const set = useCallback(
    (next: RoomMode) => {
      if (doc && (readMode(doc) !== next || !hasMode(doc))) doc.getMap(META_KEY).set(MODE_FIELD, next)
    },
    [doc],
  )
  return [mode, set]
}
