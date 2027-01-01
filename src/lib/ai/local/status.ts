/**
 * What the model on this computer is doing right now. A model in the cloud is
 * either there or not. This one has to be fetched, loaded, and then reads the
 * question at a speed people can see, so the page says which of these it is.
 */
import { useSyncExternalStore } from 'react'

export interface LocalStatus {
  phase: 'idle' | 'fetch' | 'load' | 'read' | 'write'
  /** The model for this tab that somebody asked to download, until it is here. */
  getting: string | null
  /** How far, from 0 to 1, where the engine says. */
  part: number | null
  /** The answer so far, while it is being written. */
  text: string
  /** Tokens a second, as measured last. */
  reads: number | null
  writes: number | null
}

export const RESTING: LocalStatus = { phase: 'idle', getting: null, part: null, text: '', reads: null, writes: null }

let now = RESTING
const listeners = new Set<() => void>()

export function setStatus(change: Partial<LocalStatus>): void {
  now = { ...now, ...change }
  for (const listener of listeners) listener()
}

/** Back to nothing. What was measured stays. */
export const rest = () => setStatus({ phase: 'idle', part: null, text: '' })

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/** The same in a few words, or null when nothing is going on. */
export function statusLine({ phase, part }: LocalStatus): string | null {
  const far = part === null ? '' : ` ${Math.floor(part * 100)}%`
  if (phase === 'fetch') return `Downloading the model${far}`
  if (phase === 'load') return `Loading the model${far}`
  if (phase === 'read') return `Reading${far}`
  return phase === 'write' ? 'Writing' : null
}

export function useLocalStatus(): LocalStatus {
  return useSyncExternalStore(subscribe, () => now, () => RESTING)
}
