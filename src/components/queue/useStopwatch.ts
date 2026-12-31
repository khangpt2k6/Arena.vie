import { useEffect, useState } from 'react'
import { elapsedMs } from '../../lib/clock'

/** Blocked storage only means that a reload starts the clock over. */
function recall(name: string): number {
  try {
    return Number(sessionStorage.getItem(name)) || 0
  } catch {
    return 0
  }
}

function remember(name: string, ms: number): void {
  try {
    sessionStorage.setItem(name, String(ms))
  } catch {
    // See recall.
  }
}

/**
 * Time on screen. A tab nobody is looking at does not count. A clock with a
 * name goes on after a reload, which a phone does on its own when it runs
 * short of memory.
 */
export function useStopwatch(name?: string): () => number {
  const [clock] = useState(() => ({ accumulatedMs: name ? recall(name) : 0, runningSince: document.hidden ? null : Date.now() }))
  useEffect(() => {
    const pause = () => {
      const now = Date.now()
      clock.accumulatedMs = elapsedMs(clock, now)
      clock.runningSince = document.hidden ? null : now
      if (name) remember(name, clock.accumulatedMs)
    }
    document.addEventListener('visibilitychange', pause)
    return () => {
      pause()
      document.removeEventListener('visibilitychange', pause)
    }
  }, [clock, name])
  return () => elapsedMs(clock, Date.now())
}
