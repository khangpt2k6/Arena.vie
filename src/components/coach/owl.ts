import { useSyncExternalStore } from 'react'
import { coachScope } from '../../lib/ai/coach'

/**
 * Whether the Ask Owl panel is open. One flag for its launchers: the corner,
 * the site header and a round's own bar (AskOwl.tsx).
 */
let open = false
const listeners = new Set<() => void>()

function read(): boolean {
  return open
}

function listen(onChange: () => void): () => void {
  listeners.add(onChange)
  return () => {
    listeners.delete(onChange)
  }
}

export function setOwlOpen(next: boolean): void {
  if (next === open) return
  open = next
  for (const listener of listeners) listener()
}

export function useOwlOpen(): boolean {
  return useSyncExternalStore(listen, read, read)
}

/**
 * The pages Owl stays out of: a room has its own chat, an AI round its own
 * assistant, and a replay its list of moves in the corner.
 */
export function owlAway(pathname: string): boolean {
  return coachScope(pathname).problem?.category === 'ai' || /^\/(replay\/|interview\/(?!history))[^/]+/.test(pathname)
}
