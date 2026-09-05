import { useSyncExternalStore } from 'react'
import { getAllProgress, subscribe } from '../lib/storage'
import type { ProblemProgress } from '../lib/storage'

let cache = getAllProgress()

function snapshot(): Record<string, ProblemProgress> {
  return cache
}

function listen(onChange: () => void): () => void {
  return subscribe(() => {
    cache = getAllProgress()
    onChange()
  })
}

/** Re-renders whenever progress is written anywhere in the app. */
export function useProgress(): Record<string, ProblemProgress> {
  return useSyncExternalStore(listen, snapshot, snapshot)
}

export function useProblemProgress(slug: string): ProblemProgress | undefined {
  return useProgress()[slug]
}
