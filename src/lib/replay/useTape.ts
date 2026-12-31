import { useEffect, useMemo, useRef } from 'react'
import { fingerprint } from './patch'
import { freshReplay, Recorder } from './recorder'
import { closeRound, openRound, saveReplay } from './store'
import type { Files, Replay } from './types'

const SAVE_AFTER_MS = 600

/** What the page reports while a round is played. Every call is safe before the round has loaded. */
export interface Tape {
  /** Hands one thing that happened to the recorder. */
  note(what: (recorder: Recorder) => void): void
  /** Writes the round down now and hands it over as it stands, or null when nothing has happened yet. */
  keep(): Promise<Replay | null>
  /** Ends this round. The next thing that happens starts a new one. */
  restart(files: Files): void
}

/**
 * Records the round on this page. It picks up an unfinished one after a
 * reload, and `files` is watched, so an edit made anywhere on the page is on
 * the tape without the page having to say so.
 */
export function useTape(slug: string, starter: Files, files: Files): Tape {
  const recorder = useRef<Recorder | null>(null)
  const waiting = useRef<((recorder: Recorder) => void)[]>([])
  const timer = useRef<number | undefined>(undefined)
  const latest = useRef(files)
  latest.current = files

  const tape = useMemo(() => {
    const write = async (replay: Replay) => {
      window.clearTimeout(timer.current)
      timer.current = undefined
      await saveReplay(replay)
    }
    const start = (replay: Replay) => {
      recorder.current = new Recorder(replay, starter, (next) => {
        window.clearTimeout(timer.current)
        timer.current = window.setTimeout(() => void write(next), SAVE_AFTER_MS)
      })
      for (const what of waiting.current.splice(0)) what(recorder.current)
    }
    const flush = () => {
      const now = recorder.current
      if (now && timer.current !== undefined) void write(now.replay)
    }
    return {
      start,
      flush,
      note(what: (recorder: Recorder) => void) {
        if (recorder.current) what(recorder.current)
        else waiting.current.push(what)
      },
      async keep() {
        const replay = recorder.current?.replay
        if (!replay || replay.events.length === 0) return null
        await write(replay)
        return replay
      },
      restart(next: Files) {
        const old = recorder.current?.replay
        flush()
        if (old?.events.length) void closeRound(old.id)
        start(freshReplay(slug, starter, next, Date.now()))
      },
    }
  }, [slug, starter])

  useEffect(() => {
    let left = false
    void openRound(slug).then((found) => {
      if (left) return
      // A round recorded before the problem changed cannot be added to.
      const same = found?.starter === fingerprint(starter)
      if (found && !same) void closeRound(found.id)
      tape.start(found && same ? found : freshReplay(slug, starter, latest.current, Date.now()))
      recorder.current?.sync(latest.current)
    })
    const hide = () => {
      if (document.visibilityState === 'hidden') tape.flush()
    }
    document.addEventListener('visibilitychange', hide)
    return () => {
      left = true
      document.removeEventListener('visibilitychange', hide)
      tape.flush()
      recorder.current = null
    }
  }, [slug, starter, tape])

  useEffect(() => {
    recorder.current?.sync(files)
  }, [files])

  return tape
}
