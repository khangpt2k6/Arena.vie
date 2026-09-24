import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { readNote, saveNote } from '../../lib/room/api'

const NoteEditor = lazy(() => import('./NoteEditor'))

/**
 * The interviewer's private notepad.
 *
 * One pad per room, owner only, and never on realtime, so the candidate cannot
 * read it or even tell it changed. Loaded once, then autosaved on a short
 * debounce as the interviewer types, with a small line saying where the save
 * stands so a closed tab is not a lost note.
 */

const SAVE_DELAY_MS = 900

type Status = 'idle' | 'saving' | 'saved' | 'error'

export function NotesPane({ roomId }: { roomId: string }) {
  const [body, setBody] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [loaded, setLoaded] = useState(false)
  const loadedRef = useRef(false)
  loadedRef.current = loaded
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  // The last text a save was started for, so an unchanged pad is not written on
  // every keystroke and the "Saved" line does not flicker.
  const lastSaved = useRef('')

  useEffect(() => {
    let live = true
    void readNote(roomId).then(
      (text) => {
        if (!live) return
        setBody(text)
        lastSaved.current = text
        setLoaded(true)
      },
      () => {
        if (live) setLoaded(true)
      },
    )
    return () => {
      live = false
    }
  }, [roomId])

  // Debounced save. Flushed on unmount so leaving mid-sentence keeps it.
  useEffect(() => {
    if (!loaded || body === lastSaved.current) return
    setStatus('saving')
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      const pending = body
      void saveNote(roomId, pending).then(
        () => {
          lastSaved.current = pending
          setStatus((prior) => (prior === 'saving' ? 'saved' : prior))
        },
        () => setStatus('error'),
      )
    }, SAVE_DELAY_MS)
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [body, loaded, roomId])

  // The newest text, for the unmount flush. The cleanup below runs with the
  // first render's closure, where body is still the empty string.
  const latest = useRef(body)
  latest.current = body

  useEffect(() => {
    return () => {
      // A save in flight has the latest text; flush anything still only local.
      if (loadedRef.current && latest.current !== lastSaved.current) {
        void saveNote(roomId, latest.current).catch(() => {})
      }
    }
  }, [roomId])

  const note =
    status === 'saving'
      ? 'Saving...'
      : status === 'error'
        ? 'Not saved, retrying'
        : status === 'saved'
          ? 'Saved'
          : ''

  return (
    // A reading surface, like the chat beside it: a step under the editor.
    <div className="flex h-full min-h-0 min-w-0 flex-col bg-(--room-reading)">
      <div className="flex shrink-0 items-center gap-2 px-3 py-1.5">
        <span className={`text-[11px] ${status === 'error' ? 'text-hard' : 'text-muted'}`}>
          {note}
        </span>
        <span className="ml-auto rounded border border-line px-1.5 py-px text-[10px] font-semibold tracking-wide text-muted uppercase">
          Private
        </span>
      </div>
      {loaded ? (
        <Suspense fallback={<div className="room-skel mx-3 mt-2 h-24 rounded-lg" />}>
          <NoteEditor initial={body} onChange={setBody} />
        </Suspense>
      ) : (
        <div className="room-skel mx-3 mt-2 h-24 rounded-lg" />
      )}
    </div>
  )
}
