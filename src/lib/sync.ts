import { supabase } from './supabase'
import {
  applyRemote,
  CODE_LIMIT,
  markSynced,
  snapshotStore,
  started,
  storeOwner,
  subscribe,
} from './storage'
import type { ProblemProgress, SubmissionRecord } from './storage'
import type { LanguageId } from './runtime/types'
import { fingerprint } from '../problems/starter'

/**
 * localStorage remains the copy the app reads. This module keeps a second copy
 * in Postgres so the same account picks up where it left off on another
 * machine. Nothing here is on the critical path: if a push fails the app is
 * unaffected and the next push carries the same rows again.
 */

const PUSH_DELAY_MS = 1500
/** The database refuses a longer draft, and with it every row in the same request. */
const DRAFT_BYTES = 400_000
/** Submissions looked up and sent at a time, so that their times fit in one address. */
const BATCH = 100

let userId: string | null = null
let unsubscribe: (() => void) | null = null
let timer: ReturnType<typeof setTimeout> | null = null

/** What the account holds, as far as this page knows. Only what differs is sent. */
const heldProgress = new Map<string, string>()
const heldSubmissions = new Set<string>()

/**
 * Pulls and pushes take turns. A pull that overlapped a push could read the
 * draft from just before it and take that for news from another machine.
 */
let turn: Promise<unknown> = Promise.resolve()
function inTurn<T>(work: () => Promise<T>): Promise<T> {
  const mine = turn.then(work)
  turn = mine.catch(() => undefined)
  return mine
}

interface ProgressRow {
  slug: string
  status: string
  levels_cleared: number
  attempts: number
  solved_at: string | null
  best_time_ms: number | null
  design_score: number | null
  spent_ms: number | null
  sessions: number | null
  target_minutes: number | null
}

interface SubmissionRow {
  slug: string
  submitted_at: string
  language: string
  status: string
  passed: number
  total: number
  time_ms: number
  levels_cleared: number
  total_levels: number
  code: string | null
}

interface DraftRow {
  slug: string
  language: string
  code: string
}

function draftKey(slug: string, language: string): string {
  return `${slug}::${language}`
}

function splitDraftKey(key: string): { slug: string; language: LanguageId } | null {
  const at = key.lastIndexOf('::')
  if (at < 0) return null
  return { slug: key.slice(0, at), language: key.slice(at + 2) as LanguageId }
}

/**
 * One value a column cannot hold gets every row in the same request refused,
 * and then nothing of the account syncs again. So a time from a tab left open
 * for a month, or a target of no minutes, goes up as the nearest that fits.
 */
function whole(value: number | undefined, least = 0): number | null {
  return typeof value === 'number' ? Math.round(Math.min(Math.max(value, least), 2 ** 31 - 1)) : null
}

/** The same for text, which cannot hold a NUL, or half of an emoji cut at CODE_LIMIT. */
function plain(code: string): string {
  return code.replace(/[\0\p{Cs}]/gu, '')
}

function progressRow(id: string, slug: string, entry: ProblemProgress) {
  return {
    user_id: id,
    slug,
    status: entry.status,
    levels_cleared: entry.levelsCleared,
    attempts: entry.attempts,
    solved_at: entry.solvedAt ? new Date(entry.solvedAt).toISOString() : null,
    best_time_ms: whole(entry.bestTimeMs),
    design_score: entry.designScore ?? null,
    spent_ms: entry.spentMs ?? 0,
    sessions: entry.sessions ?? 0,
    target_minutes: whole(entry.targetMinutes, 1),
  }
}

/**
 * Read every row this account owns and fold it into what the browser holds.
 *
 * Answers with the keys of the drafts that came down, or null when the account
 * changed while the rows were on their way.
 */
export function pullFromCloud(id: string): Promise<string[] | null> {
  userId = id
  return inTurn(() => pull(id))
}

async function pull(id: string): Promise<string[] | null> {
  if (!supabase || userId !== id) return null

  const [progressResult, submissionResult, draftResult] = await Promise.all([
    supabase.from('problem_progress').select('*'),
    supabase.from('submissions').select('*').order('submitted_at', { ascending: false }),
    supabase.from('drafts').select('*'),
  ])
  if (userId !== id) return null

  const failure = progressResult.error ?? submissionResult.error ?? draftResult.error
  if (failure) throw new Error(failure.message)

  heldProgress.clear()
  heldSubmissions.clear()

  const historyBySlug = new Map<string, SubmissionRecord[]>()
  for (const row of (submissionResult.data ?? []) as SubmissionRow[]) {
    const at = Date.parse(row.submitted_at)
    heldSubmissions.add(`${row.slug}@${at}`)
    const list = historyBySlug.get(row.slug) ?? []
    list.push({
      at,
      language: row.language as LanguageId,
      status: row.status as SubmissionRecord['status'],
      passed: row.passed,
      total: row.total,
      timeMs: row.time_ms,
      levelsCleared: row.levels_cleared,
      totalLevels: row.total_levels,
      code: row.code ?? undefined,
    })
    historyBySlug.set(row.slug, list)
  }

  const progress: Record<string, ProblemProgress> = {}
  for (const row of (progressResult.data ?? []) as ProgressRow[]) {
    progress[row.slug] = {
      status: row.status as ProblemProgress['status'],
      levelsCleared: row.levels_cleared,
      attempts: row.attempts,
      solvedAt: row.solved_at ? Date.parse(row.solved_at) : undefined,
      bestTimeMs: row.best_time_ms ?? undefined,
      designScore: row.design_score ?? undefined,
      // Defaulted to 0 in Postgres, so a null here is a row written before the
      // clock existed rather than a row with nothing spent. Both read as zero.
      spentMs: row.spent_ms ?? 0,
      sessions: row.sessions ?? 0,
      targetMinutes: row.target_minutes ?? undefined,
      history: historyBySlug.get(row.slug) ?? [],
    }
    heldProgress.set(row.slug, JSON.stringify(progressRow(id, row.slug, progress[row.slug])))
  }

  const drafts: Record<string, string> = {}
  for (const row of (draftResult.data ?? []) as DraftRow[]) {
    drafts[draftKey(row.slug, row.language)] = row.code
  }

  return applyRemote(progress, drafts)
}

/** Watch local writes and mirror them up, coalescing a burst into one round. */
export function startPushing(id: string): void {
  userId = id
  unsubscribe?.()
  unsubscribe = subscribe(schedule)
  schedule()
}

export function stopPushing(): void {
  unsubscribe?.()
  unsubscribe = null
  if (timer) clearTimeout(timer)
  timer = null
  userId = null
}

function schedule(): void {
  if (!userId) return
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => {
    void pushNow()
  }, PUSH_DELAY_MS)
}

/** Send what changed. False when some of it is still only in this browser. */
export async function pushNow(): Promise<boolean> {
  if (timer) clearTimeout(timer)
  timer = null
  try {
    return await inTurn(push)
  } catch (error) {
    // A failed push is not the user's problem. The rows are still local, and
    // the next local write schedules the same round again.
    console.warn('progress sync failed', error)
    return false
  }
}

async function push(): Promise<boolean> {
  const id = userId
  // Nothing goes up before the first pull is folded in, which is when the
  // watching starts: until then it could put older rows over newer ones.
  if (!supabase || !id || !unsubscribe) return false
  // Another tab may have changed accounts since. That work is not this account's.
  if (storeOwner() !== id) return false
  const store = snapshotStore()
  let complete = true

  const progressRows = Object.entries(store.progress)
    .map(([slug, entry]) => progressRow(id, slug, entry))
    .filter((row) => heldProgress.get(row.slug) !== JSON.stringify(row))
  if (progressRows.length) {
    const { error } = await supabase
      .from('problem_progress')
      .upsert(progressRows, { onConflict: 'user_id,slug' })
    if (error) throw new Error(error.message)
    for (const row of progressRows) heldProgress.set(row.slug, JSON.stringify(row))
  }

  const drafts: Record<string, string> = {}
  const draftRows = Object.entries(store.drafts).flatMap(([key, text]) => {
    const parsed = splitDraftKey(key)
    const code = plain(text)
    const base = store.synced[key]
    if (!parsed || !code || base === fingerprint(code)) return []
    // An untouched draft is only news to an account that holds an older one: somebody reset it.
    if (base === undefined && !started(store, key)) return []
    if (new Blob([code]).size > DRAFT_BYTES) {
      complete = false
      return []
    }
    drafts[key] = code
    return [{ user_id: id, slug: parsed.slug, language: parsed.language, code }]
  })
  if (draftRows.length) {
    const { error } = await supabase
      .from('drafts')
      .upsert(draftRows, { onConflict: 'user_id,slug,language' })
    if (error) throw new Error(error.message)
    markSynced(drafts)
  }

  await pushNewSubmissions(id, store.progress)
  return complete
}

/**
 * Submissions are append only and have no natural key, so the timestamp does
 * the deduplicating: ask which of these the account already has and insert
 * only the rest. Asking for those alone, and not for the whole list, keeps the
 * answer right for an account with more rows than one request returns.
 */
async function pushNewSubmissions(
  id: string,
  progress: Record<string, ProblemProgress>,
): Promise<void> {
  if (!supabase) return

  const rows = Object.entries(progress).flatMap(([slug, entry]) =>
    entry.history
      .filter((record) => !heldSubmissions.has(`${slug}@${record.at}`))
      .map((record) => ({
        user_id: id,
        slug,
        submitted_at: new Date(record.at).toISOString(),
        language: record.language,
        status: record.status,
        passed: record.passed,
        total: record.total,
        time_ms: whole(record.timeMs),
        levels_cleared: record.levelsCleared,
        total_levels: record.totalLevels,
        code: record.code ? plain(record.code.slice(0, CODE_LIMIT)) : null,
      })),
  )
  const key = (row: { slug: string; submitted_at: string }) =>
    `${row.slug}@${Date.parse(row.submitted_at)}`

  for (let from = 0; from < rows.length; from += BATCH) {
    const batch = rows.slice(from, from + BATCH)
    const { data, error } = await supabase
      .from('submissions')
      .select('slug, submitted_at')
      .in('submitted_at', batch.map((row) => row.submitted_at))
    if (error) throw new Error(error.message)
    const known = new Set((data ?? []).map(key))

    const fresh = batch.filter((row) => !known.has(key(row)))
    if (fresh.length) {
      const { error: insertError } = await supabase.from('submissions').insert(fresh)
      if (insertError) throw new Error(insertError.message)
    }
    for (const row of batch) heldSubmissions.add(key(row))
  }
}
