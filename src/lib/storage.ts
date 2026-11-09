import type { LanguageId } from './runtime/types'
import { mergeSessions, mergeSpent } from './clock'
import type { SubmissionStatus } from './judge'

// Every key in the app keeps the pre-rename `oop-arena.` prefix. Changing it
// would orphan everyone's saved progress.
const NAMESPACE = 'oop-arena.v1'

/** Records kept per problem. Older ones fall off the end. */
const HISTORY_LIMIT = 15
/** Only the newest few keep a code snapshot, to bound how much space this takes. */
export const CODE_SNAPSHOTS = 10
const CODE_LIMIT = 20000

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
  /** The submitted source. Dropped from older records to save space. */
  code?: string
}

export interface ProblemProgress {
  status: ProblemStatus
  levelsCleared: number
  attempts: number
  solvedAt?: number
  bestTimeMs?: number
  designScore?: number
  /**
   * Tutorial steps whose answer was shown.
   *
   * Seen is not the same as solved, and the two are reported apart at the end
   * of a tutorial. Optional on read because records written before this field
   * existed have no array, so every reader goes through `mergeRevealed` or
   * defaults to an empty list.
   */
  revealed?: number[]
  /**
   * Wall clock milliseconds spent on this problem, summed over every sitting.
   *
   * Not `bestTimeMs`, which is how long the tests took to execute. This is the
   * number the countdown is about. Optional on read because records written
   * before the clock existed have none, and an absent value means zero rather
   * than unknown.
   */
  spentMs?: number
  /** How many separate sittings the clock has run for. */
  sessions?: number
  /** This solver's own budget, overriding the problem's authored one. */
  targetMinutes?: number
  history: SubmissionRecord[]
}

export interface Store {
  progress: Record<string, ProblemProgress>
  drafts: Record<string, string>
  /**
   * Draft key to the fingerprint of the scaffold that draft has been
   * reconciled against: the one it was seeded from, or the one the solver
   * chose to keep their own code over.
   *
   * Kept apart from `drafts` rather than boxed in with the code so the draft
   * stays the plain string that `src/lib/sync.ts` ships to the account, and so
   * an older build that knows nothing about this field still reads the store.
   */
  seeds: Record<string, string>
  language: LanguageId
  /** When the user last downloaded a backup, so we can say how stale it is. */
  lastExportAt?: number
}

const EMPTY: Store = { progress: {}, drafts: {}, seeds: {}, language: 'python' }

function read(): Store {
  try {
    const raw = localStorage.getItem(NAMESPACE)
    if (!raw) return { ...EMPTY }
    const parsed = JSON.parse(raw) as Partial<Store>
    return {
      progress: parsed.progress ?? {},
      drafts: parsed.drafts ?? {},
      seeds: parsed.seeds ?? {},
      language: parsed.language ?? 'python',
      lastExportAt: parsed.lastExportAt,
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

/** Keeps recent submissions whole and strips code from the older ones. */
function trimHistory(history: SubmissionRecord[]): SubmissionRecord[] {
  return history.slice(0, HISTORY_LIMIT).map((entry, index) => {
    if (index < CODE_SNAPSHOTS) {
      const code = entry.code?.slice(0, CODE_LIMIT)
      return code ? { ...entry, code } : entry
    }
    if (!entry.code) return entry
    const { code: _dropped, ...rest } = entry
    return rest
  })
}

/**
 * Two reveal lists, combined.
 *
 * Always a union, in both the import and the sync path. A step whose answer was
 * shown on one device cannot be un-shown by solving it on another, because the
 * mark is an honest record of how the tutorial went and not a score to defend.
 */
export function mergeRevealed(
  mine: number[] | undefined,
  theirs: number[] | undefined,
): number[] {
  return [...new Set([...(mine ?? []), ...(theirs ?? [])])].sort((a, b) => a - b)
}

export function recordSubmission(slug: string, record: SubmissionRecord): void {
  const store = read()
  const current: ProblemProgress = store.progress[slug] ?? {
    status: 'todo',
    levelsCleared: 0,
    attempts: 0,
    revealed: [],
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
    history: trimHistory([record, ...current.history]),
  }

  store.progress[slug] = next
  commit(store)
}

/**
 * Whether the judge itself saw this problem solved: an accepted submission
 * that cleared every level. Anything else marked solved was ticked by hand.
 *
 * Derived from history rather than stored as a flag, so it survives the sync
 * without a new column. History is capped, so a judged solve whose accepted
 * record has aged out reads as a hand mark, which only means it can be
 * unticked.
 */
export function isJudgedSolved(entry: ProblemProgress | undefined): boolean {
  return (
    entry?.status === 'solved' &&
    entry.history.some((record) => record.status === 'accepted' && record.levelsCleared >= record.totalLevels)
  )
}

/**
 * Tick a problem done by hand, or take the tick back.
 *
 * For problems solved elsewhere, or ones there is no judge for. Unticking
 * leaves a judged solve alone: that one is a result, not a note.
 */
export function setMarkedDone(slug: string, done: boolean): void {
  const store = read()
  const current: ProblemProgress = store.progress[slug] ?? {
    status: 'todo',
    levelsCleared: 0,
    attempts: 0,
    revealed: [],
    history: [],
  }
  if (done) {
    if (current.status === 'solved') return
    store.progress[slug] = { ...current, status: 'solved', solvedAt: current.solvedAt ?? Date.now() }
  } else {
    if (current.status !== 'solved' || isJudgedSolved(current)) return
    const touched = current.attempts > 0 || (current.spentMs ?? 0) > 0 || current.history.length > 0
    store.progress[slug] = { ...current, status: touched ? 'attempted' : 'todo', solvedAt: undefined }
  }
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

/**
 * Bank time against a problem, and count the sitting if this is a new one.
 *
 * Called on a timer while the clock runs rather than once when it stops, so a
 * closed tab or a crashed browser loses at most one interval instead of the
 * whole sitting. That makes it the most frequent write in the app, which is
 * why it takes a delta and does no reading of its own beyond the one row.
 *
 * `fresh` is the page saying this is a sitting it has not counted yet. The
 * clock component sets it once per mount, so reloading a problem three times
 * is three sittings and pausing twice within one is still one.
 */
export function recordClock(slug: string, addMs: number, fresh = false): void {
  if (addMs <= 0 && !fresh) return
  const store = read()
  const current: ProblemProgress = store.progress[slug] ?? {
    status: 'todo',
    levelsCleared: 0,
    attempts: 0,
    revealed: [],
    history: [],
  }
  store.progress[slug] = {
    ...current,
    spentMs: (current.spentMs ?? 0) + Math.max(0, addMs),
    sessions: (current.sessions ?? 0) + (fresh ? 1 : 0),
  }
  commit(store)
}

/**
 * Set this solver's own budget for a problem, or clear it.
 *
 * Clearing stores nothing rather than storing the authored number, so a
 * problem that is later re-rated moves this solver's countdown with it. A
 * solver who genuinely wants today's figure pinned can type it in, which is
 * the difference between having no opinion and having the same one.
 */
export function setTargetMinutes(slug: string, minutes: number | undefined): void {
  const store = read()
  const current: ProblemProgress = store.progress[slug] ?? {
    status: 'todo',
    levelsCleared: 0,
    attempts: 0,
    revealed: [],
    history: [],
  }
  const clean =
    typeof minutes === 'number' && Number.isFinite(minutes) && minutes > 0
      ? Math.round(minutes)
      : undefined
  store.progress[slug] = { ...current, targetMinutes: clean }
  commit(store)
}

/**
 * Mark a tutorial step as shown.
 *
 * Revealing hands over the answer, it does not open the next step: that still
 * takes a green run. So this touches `revealed` and nothing else, and in
 * particular it does not move `levelsCleared`.
 */
export function recordReveal(slug: string, level: number): void {
  const store = read()
  const current = store.progress[slug]
  if (!current) {
    store.progress[slug] = {
      status: 'attempted',
      levelsCleared: 0,
      attempts: 0,
      revealed: [level],
      history: [],
    }
  } else {
    store.progress[slug] = {
      ...current,
      revealed: mergeRevealed(current.revealed, [level]),
    }
  }
  commit(store)
}

/**
 * Put a tiered problem back to `cleared` levels, for "go back to level N".
 *
 * Only the counter moves. History, the solved mark and the clock stay, since
 * they record what happened rather than where the solver is now. The sync
 * pushes the row as it is, so the lower count reaches the account too.
 */
export function setLevelsCleared(slug: string, cleared: number): void {
  const store = read()
  const current = store.progress[slug]
  if (!current || current.levelsCleared === cleared) return
  store.progress[slug] = { ...current, levelsCleared: Math.max(0, cleared) }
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
  delete store.seeds[draftKey(slug, language)]
  commit(store)
}

/** The fingerprint of the scaffold this draft was seeded from, if recorded. */
export function getDraftSeed(slug: string, language: LanguageId): string | undefined {
  return read().seeds[draftKey(slug, language)]
}

export function setDraftSeed(slug: string, language: LanguageId, seed: string): void {
  const store = read()
  store.seeds[draftKey(slug, language)] = seed
  write(store)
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

// ---- backup and restore ---------------------------------------------------

/**
 * localStorage is per browser and per origin, so it does not travel between
 * machines and it dies with the site data. These two give the user a file they
 * own, which is the only portable path that keeps the app serverless.
 */

export interface BackupFile {
  format: 'oop-arena-backup'
  version: 1
  exportedAt: string
  store: Store
}

export function exportProgress(): string {
  const store = read()
  const backup: BackupFile = {
    format: 'oop-arena-backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    store,
  }
  const json = JSON.stringify(backup, null, 2)
  commit({ ...store, lastExportAt: Date.now() })
  return json
}

export function lastExportAt(): number | undefined {
  return read().lastExportAt
}

export interface ImportOutcome {
  ok: boolean
  message: string
}

export function importProgress(raw: string, mode: 'merge' | 'replace'): ImportOutcome {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, message: 'That file is not valid JSON.' }
  }

  const backup = parsed as Partial<BackupFile>
  if (backup?.format !== 'oop-arena-backup' || !backup.store) {
    return { ok: false, message: 'That file is not an Arena.vie backup.' }
  }

  const incoming = backup.store
  const current = read()
  const next: Store =
    mode === 'replace'
      ? {
          progress: incoming.progress ?? {},
          drafts: incoming.drafts ?? {},
          // A backup written before seeds existed carries none, and a draft
          // with no seed is treated as unknown provenance rather than as
          // current, so the editor asks instead of assuming.
          seeds: incoming.seeds ?? {},
          language: incoming.language ?? 'python',
        }
      : {
          // On a merge the better result wins per problem, so importing an old
          // backup can never walk your progress backwards.
          progress: mergeProgress(current.progress, incoming.progress ?? {}),
          drafts: { ...current.drafts, ...(incoming.drafts ?? {}) },
          // Seeds follow their drafts, so an imported draft is judged against
          // the scaffold it actually came from.
          seeds: { ...current.seeds, ...(incoming.seeds ?? {}) },
          language: incoming.language ?? current.language,
        }

  commit(next)
  const count = Object.keys(next.progress).length
  return { ok: true, message: `Restored progress for ${count} problems.` }
}

function mergeProgress(
  current: Record<string, ProblemProgress>,
  incoming: Record<string, ProblemProgress>,
): Record<string, ProblemProgress> {
  const merged: Record<string, ProblemProgress> = { ...current }
  for (const [slug, entry] of Object.entries(incoming)) {
    const mine = merged[slug]
    if (!mine) {
      merged[slug] = entry
      continue
    }
    const history = [...mine.history, ...entry.history]
      .sort((a, b) => b.at - a.at)
      .filter((record, index, all) => all.findIndex((o) => o.at === record.at) === index)
    merged[slug] = {
      status: mine.status === 'solved' || entry.status === 'solved' ? 'solved' : mine.status,
      levelsCleared: Math.max(mine.levelsCleared, entry.levelsCleared),
      attempts: mine.attempts + entry.attempts,
      spentMs: (mine.spentMs ?? 0) + (entry.spentMs ?? 0),
      sessions: (mine.sessions ?? 0) + (entry.sessions ?? 0),
      targetMinutes: mine.targetMinutes ?? entry.targetMinutes,
      solvedAt: Math.min(
        mine.solvedAt ?? Number.POSITIVE_INFINITY,
        entry.solvedAt ?? Number.POSITIVE_INFINITY,
      ) || undefined,
      bestTimeMs: Math.min(
        mine.bestTimeMs ?? Number.POSITIVE_INFINITY,
        entry.bestTimeMs ?? Number.POSITIVE_INFINITY,
      ),
      designScore: Math.max(mine.designScore ?? 0, entry.designScore ?? 0) || undefined,
      revealed: mergeRevealed(mine.revealed, entry.revealed),
      history: trimHistory(history),
    }
  }
  return merged
}

/** Roughly how much room this app is taking, so the user is never surprised. */
export function storageUsage(): { bytes: number; problems: number; submissions: number } {
  const store = read()
  let bytes = 0
  try {
    bytes = (localStorage.getItem(NAMESPACE) ?? '').length
  } catch {
    bytes = 0
  }
  const entries = Object.values(store.progress)
  return {
    bytes,
    problems: entries.length,
    submissions: entries.reduce((total, entry) => total + entry.history.length, 0),
  }
}

// ---- is anything actually being saved --------------------------------------

export type StorageStatus = 'ok' | 'unavailable' | 'full'

/**
 * A private window, blocked site data or a full quota all make writes fail.
 * Every write here is wrapped in a try so the app keeps working, which means
 * the failure is invisible unless we go and look for it.
 */
export function storageStatus(): StorageStatus {
  const probe = `${NAMESPACE}.probe`
  try {
    localStorage.setItem(probe, '1')
    localStorage.removeItem(probe)
    return 'ok'
  } catch (error) {
    const name = (error as { name?: string })?.name ?? ''
    const quota = name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED'
    return quota ? 'full' : 'unavailable'
  }
}

/** localStorage is scoped to this exact origin, which is why moving hosts loses it. */
export function storageOrigin(): string {
  try {
    return window.location.origin
  } catch {
    return 'unknown origin'
  }
}

// ---- cloud sync -----------------------------------------------------------

/**
 * localStorage stays the copy the app reads and writes. These two are the only
 * seam the Supabase sync needs: hand it everything to push, and fold back what
 * comes down.
 */

export function snapshotStore(): Store {
  return read()
}

/**
 * Fold the server's copy into this browser's.
 *
 * This is not the same merge an imported backup gets. A backup may be an
 * unrelated history, so attempts there are summed. The server holds a copy of
 * this same history, so summing would double count every time a device syncs.
 * Every counter takes the larger of the two instead, which makes the merge
 * idempotent: syncing twice is the same as syncing once.
 */
export function applyRemote(
  progress: Record<string, ProblemProgress>,
  drafts: Record<string, string>,
): void {
  const current = read()
  const merged: Record<string, ProblemProgress> = { ...current.progress }

  for (const [slug, theirs] of Object.entries(progress)) {
    const mine = merged[slug]
    if (!mine) {
      merged[slug] = theirs
      continue
    }
    const history = [...mine.history, ...theirs.history]
      .sort((a, b) => b.at - a.at)
      .filter((record, index, all) => all.findIndex((o) => o.at === record.at) === index)
    const solved = mine.status === 'solved' || theirs.status === 'solved'
    const attempted = mine.status === 'attempted' || theirs.status === 'attempted'
    const times = [mine.bestTimeMs, theirs.bestTimeMs].filter(
      (value): value is number => typeof value === 'number',
    )
    const solvedAts = [mine.solvedAt, theirs.solvedAt].filter(
      (value): value is number => typeof value === 'number',
    )
    merged[slug] = {
      status: solved ? 'solved' : attempted ? 'attempted' : 'todo',
      levelsCleared: Math.max(mine.levelsCleared, theirs.levelsCleared),
      attempts: Math.max(mine.attempts, theirs.attempts),
      spentMs: mergeSpent(mine.spentMs, theirs.spentMs),
      sessions: mergeSessions(mine.sessions, theirs.sessions),
      // A target is an intent rather than a count, so there is nothing to
      // reconcile. Whatever this browser last set wins, and the server only
      // fills in a problem this browser never set one on.
      targetMinutes: mine.targetMinutes ?? theirs.targetMinutes,
      solvedAt: solvedAts.length ? Math.min(...solvedAts) : undefined,
      bestTimeMs: times.length ? Math.min(...times) : undefined,
      designScore: Math.max(mine.designScore ?? 0, theirs.designScore ?? 0) || undefined,
      revealed: mergeRevealed(mine.revealed, theirs.revealed),
      history: trimHistory(history),
    }
  }

  // A draft is a live editor buffer. Whatever is open in this browser wins, and
  // the server only fills in problems this browser has never touched.
  commit({
    ...current,
    progress: merged,
    drafts: { ...drafts, ...current.drafts },
  })
}
