import type { LanguageId } from './runtime/types'
import type { SubmissionStatus } from './judge'

const NAMESPACE = 'oop-arena.v1'

export type ProblemStatus = 'todo' | 'attempted' | 'solved'

export interface SubmissionRecord {
  at: number
  language: LanguageId
  status: SubmissionStatus
  passed: number
  total: number
  timeMs: number
  levelsCleared: number
  /** A problem counts as solved only once every level is cleared. */
  totalLevels: number
}

export interface ProblemProgress {
  status: ProblemStatus
  levelsCleared: number
  attempts: number
  solvedAt?: number
  bestTimeMs?: number
  designScore?: number
  history: SubmissionRecord[]
}

interface Store {
  progress: Record<string, ProblemProgress>
  drafts: Record<string, string>
  language: LanguageId
}

const EMPTY: Store = { progress: {}, drafts: {}, language: 'python' }

function read(): Store {
  try {
    const raw = localStorage.getItem(NAMESPACE)
    if (!raw) return { ...EMPTY }
    const parsed = JSON.parse(raw) as Partial<Store>
    return {
      progress: parsed.progress ?? {},
      drafts: parsed.drafts ?? {},
      language: parsed.language ?? 'python',
    }
  } catch {
    // A private window or blocked site data lands here. Run without memory.
    return { ...EMPTY }
  }
}

function write(store: Store): void {
  try {
    localStorage.setItem(NAMESPACE, JSON.stringify(store))
  } catch {
    // Quota or blocked storage. Losing a draft beats crashing the editor.
  }
}

const listeners = new Set<() => void>()

function commit(store: Store): void {
  write(store)
  for (const listener of listeners) listener()
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getAllProgress(): Record<string, ProblemProgress> {
  return read().progress
}

export function getProgress(slug: string): ProblemProgress | undefined {
  return read().progress[slug]
}

export function recordSubmission(slug: string, record: SubmissionRecord): void {
  const store = read()
  const current: ProblemProgress = store.progress[slug] ?? {
    status: 'todo',
    levelsCleared: 0,
    attempts: 0,
    history: [],
  }

  const clearedNow = Math.max(current.levelsCleared, record.levelsCleared)
  const solved = record.status === 'accepted' && clearedNow >= record.totalLevels
  const next: ProblemProgress = {
    ...current,
    status: solved ? 'solved' : current.status === 'solved' ? 'solved' : 'attempted',
    levelsCleared: clearedNow,
    attempts: current.attempts + 1,
    solvedAt: solved ? (current.solvedAt ?? record.at) : current.solvedAt,
    bestTimeMs: solved
      ? Math.min(current.bestTimeMs ?? Number.POSITIVE_INFINITY, record.timeMs)
      : current.bestTimeMs,
    history: [record, ...current.history].slice(0, 20),
  }

  store.progress[slug] = next
  commit(store)
}

export function recordDesignScore(slug: string, score: number): void {
  const store = read()
  const current = store.progress[slug]
  if (!current) {
    store.progress[slug] = {
      status: 'attempted',
      levelsCleared: 0,
      attempts: 0,
      designScore: score,
      history: [],
    }
  } else {
    store.progress[slug] = { ...current, designScore: score }
  }
  commit(store)
}

function draftKey(slug: string, language: LanguageId): string {
  return `${slug}::${language}`
}

export function getDraft(slug: string, language: LanguageId): string | undefined {
  return read().drafts[draftKey(slug, language)]
}

export function saveDraft(slug: string, language: LanguageId, code: string): void {
  const store = read()
  store.drafts[draftKey(slug, language)] = code
  write(store)
}

export function clearDraft(slug: string, language: LanguageId): void {
  const store = read()
  delete store.drafts[draftKey(slug, language)]
  commit(store)
}

export function getPreferredLanguage(): LanguageId {
  return read().language
}

export function setPreferredLanguage(language: LanguageId): void {
  const store = read()
  store.language = language
  write(store)
}

export function resetEverything(): void {
  try {
    localStorage.removeItem(NAMESPACE)
  } catch {
    // Nothing to clear when storage is unavailable.
  }
  for (const listener of listeners) listener()
}
