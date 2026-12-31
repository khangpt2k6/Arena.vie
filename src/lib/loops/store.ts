/** The loops' state in the browser. One copy, shared by the bar, the pages and other tabs. */
import { useSyncExternalStore } from 'react'
import { parse, reduce } from './state'
import type { LoopAction, LoopsState } from './state'

const KEY = 'oop-arena.loops.v1'

let raw: string | null = null
let state = parse(null)
/** Blocked or full storage. A run still works, for as long as the page is open. */
let blocked = false
const listeners = new Set<() => void>()

export function getLoops(): LoopsState {
  let now = raw
  try {
    if (!blocked) now = localStorage.getItem(KEY)
  } catch {
    blocked = true
  }
  if (now !== raw) {
    raw = now
    state = parse(now)
  }
  return state
}

/** Reads before it writes, so two tabs never undo each other. */
export function act(action: LoopAction): LoopsState {
  state = reduce(getLoops(), action)
  raw = JSON.stringify(state)
  try {
    if (!blocked) localStorage.setItem(KEY, raw)
  } catch {
    blocked = true
  }
  for (const listener of listeners) listener()
  return state
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  const onStorage = ({ key }: StorageEvent) => {
    if (key === KEY || key === null) listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

export function useLoops(): LoopsState {
  return useSyncExternalStore(subscribe, getLoops, getLoops)
}
