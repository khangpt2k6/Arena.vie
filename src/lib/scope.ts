import { useMemo, useSyncExternalStore } from 'react'
import { groupedProblems, problems } from '../problems'
import { isRarelyAsked } from '../problems/tiers'
import type { Problem, TopicGroup } from '../problems/types'

/**
 * Whether the list shows the rarely asked problems too. Off by default, so the
 * list is the intern set. Per browser, under its own key, like favorites. The
 * key keeps its first name so nobody's choice resets.
 */
const KEY = 'oop-arena.showAdvanced'

function read(): boolean {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

let cache = read()
const listeners = new Set<() => void>()

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY) return
    cache = read()
    listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

function get(): boolean {
  return cache
}

export function setShowRare(show: boolean): void {
  cache = show
  try {
    localStorage.setItem(KEY, show ? '1' : '0')
  } catch {
    // Blocked storage. The choice still holds for this page.
  }
  for (const listener of listeners) listener()
}

export function useShowRare(): boolean {
  return useSyncExternalStore(subscribe, get, get)
}

/** The problems the list, the roadmap and the counters should show right now. */
export function useVisibleProblems(): Problem[] {
  const show = useShowRare()
  return useMemo(() => (show ? problems : problems.filter((problem) => !isRarelyAsked(problem))), [show])
}

/** The roadmap groups with only the visible problems in them. Empty groups are kept. */
export function useVisibleGroups(): { group: TopicGroup; problems: Problem[] }[] {
  const show = useShowRare()
  return useMemo(
    () =>
      groupedProblems.map(({ group, problems: members }) => ({
        group,
        problems: show ? members : members.filter((problem) => !isRarelyAsked(problem)),
      })),
    [show],
  )
}

export const rareCount = problems.filter(isRarelyAsked).length
