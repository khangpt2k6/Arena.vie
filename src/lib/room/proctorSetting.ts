import { useCallback, useSyncExternalStore } from 'react'
import type * as Y from 'yjs'
import { META_KEY } from '../board/mode'

/**
 * Whether the room proctors its candidates.
 *
 * The interviewer picks it when opening the room. Proctored, the candidate
 * passes the full setup check (rules, camera, mic, screen, full screen) and is
 * watched for the whole session. Not proctored, they only check their camera
 * and mic before coming in, and nothing is flagged.
 *
 * Kept in the room's Y.Doc beside the mode, for the same reasons: every seat
 * follows it live, and there is no column to add on the server. Unset reads as
 * proctored, which is what every room was before the choice existed.
 */

const FIELD = 'proctored'

/** The query parameter the lobby opens a room with, read once by the owner. */
export const PROCTOR_PARAM = 'proctor'

export function readProctored(doc: Y.Doc | null): boolean {
  return doc?.getMap(META_KEY).get(FIELD) !== false
}

/** Whether anybody has set it yet. The lobby's choice only fills an empty room. */
export function hasProctored(doc: Y.Doc): boolean {
  return doc.getMap(META_KEY).has(FIELD)
}

export function useProctored(doc: Y.Doc | null): [boolean, (next: boolean) => void] {
  const subscribe = useCallback(
    (notify: () => void) => {
      if (!doc) return () => {}
      const meta = doc.getMap(META_KEY)
      meta.observe(notify)
      return () => meta.unobserve(notify)
    },
    [doc],
  )
  const proctored = useSyncExternalStore(subscribe, () => readProctored(doc))
  const set = useCallback(
    (next: boolean) => {
      if (doc) doc.getMap(META_KEY).set(FIELD, next)
    },
    [doc],
  )
  return [proctored, set]
}
