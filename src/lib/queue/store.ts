/** The merge queue's state in the browser. One copy, shared by the page and by other tabs. */
import { parse, reduce } from './state'
import type { QueueAction, QueueState } from './state'

const KEY = 'oop-arena.queue.v1'

let raw: string | null = null
let state = parse(null)
/** Blocked or full storage. The queue still works, for as long as the page is open. */
let blocked = false

export function getQueue(): QueueState {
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

/** Reads before it writes, so two tabs never undo each other's answers. */
export function act(action: QueueAction): QueueState {
  state = reduce(getQueue(), action)
  raw = JSON.stringify(state)
  try {
    localStorage.setItem(KEY, raw)
  } catch {
    blocked = true
  }
  return state
}
