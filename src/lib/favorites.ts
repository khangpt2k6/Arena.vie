import { useSyncExternalStore } from 'react'

/**
 * Starred problems. Per browser only, under its own key so the progress store
 * and its sync path never see it.
 */
const KEY = 'oop-arena.favorites'

function read(): ReadonlySet<string> {
  try {
    const raw = localStorage.getItem(KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return new Set(Array.isArray(parsed) ? parsed.filter((slug) => typeof slug === 'string') : [])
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
  // Another tab starring something should show up here too.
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

export function getFavorites(): ReadonlySet<string> {
  return cache
}

export function toggleFavorite(slug: string): void {
  const next = new Set(cache)
  if (next.has(slug)) next.delete(slug)
  else next.add(slug)
  cache = next
  try {
    localStorage.setItem(KEY, JSON.stringify([...next]))
  } catch {
    // Blocked storage. The star still holds for this page.
  }
  announce()
}

export function useFavorites(): ReadonlySet<string> {
  return useSyncExternalStore(subscribe, getFavorites, getFavorites)
}
