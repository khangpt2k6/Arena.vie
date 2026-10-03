import { useSyncExternalStore } from 'react'

import type { CompanyTag } from '../problems/types'

/**
 * Companies saved to the sidebar, the way LeetCode's "Saved by me" list works.
 * Per browser only, under its own key, like favorites. Kept in the order they
 * were saved so the sidebar does not reshuffle.
 */
const KEY = 'oop-arena.savedCompanies'

function read(): ReadonlySet<CompanyTag> {
  try {
    const raw = localStorage.getItem(KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return new Set(Array.isArray(parsed) ? parsed.filter((id): id is CompanyTag => typeof id === 'string') : [])
  } catch {
    return new Set()
  }
}

let cache = read()
const listeners = new Set<() => void>()

function announce(): void {
  for (const listener of listeners) listener()
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  // Another tab saving a company should show up here too.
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

export function getSavedCompanies(): ReadonlySet<CompanyTag> {
  return cache
}

export function toggleSavedCompany(id: CompanyTag): void {
  const next = new Set(cache)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  cache = next
  try {
    localStorage.setItem(KEY, JSON.stringify([...next]))
  } catch {
    // Blocked storage. The save still holds for this page.
  }
  announce()
}

export function useSavedCompanies(): ReadonlySet<CompanyTag> {
  return useSyncExternalStore(subscribe, getSavedCompanies, getSavedCompanies)
}
