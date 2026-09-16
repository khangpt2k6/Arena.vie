import { supabase } from './supabase'
import { applyRemote, snapshotStore, subscribe } from './storage'
import type { ProblemProgress, SubmissionRecord } from './storage'
import type { LanguageId } from './runtime/types'

/**
 * localStorage remains the copy the app reads. This module keeps a second copy
 * in Postgres so the same account picks up where it left off on another
 * machine. Nothing here is on the critical path: if a push fails the app is
 * unaffected and the next push carries the same rows again.
 */

const PUSH_DELAY_MS = 1500

let userId: string | null = null
let unsubscribe: (() => void) | null = null
let timer: ReturnType<typeof setTimeout> | null = null
let inFlight = false
let dirty = false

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

/** Read every row this account owns and fold it into what the browser holds. */
export async function pullFromCloud(id: string): Promise<void> {
  if (!supabase) return

  const [progressResult, submissionResult, draftResult] = await Promise.all([
    supabase.from('problem_progress').select('*'),
    supabase.from('submissions').select('*').order('submitted_at', { ascending: false }),
    supabase.from('drafts').select('*'),
  ])

  const failure = progressResult.error ?? submissionResult.error ?? draftResult.error
  if (failure) throw new Error(failure.message)

  const historyBySlug = new Map<string, SubmissionRecord[]>()
  for (const row of (submissionResult.data ?? []) as SubmissionRow[]) {
    const list = historyBySlug.get(row.slug) ?? []
    list.push({
      at: Date.parse(row.submitted_at),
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
  }

  const drafts: Record<string, string> = {}
  for (const row of (draftResult.data ?? []) as DraftRow[]) {
    drafts[draftKey(row.slug, row.language)] = row.code
  }

  userId = id
  applyRemote(progress, drafts)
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
  dirty = false
}

function schedule(): void {
  if (!userId) return
  dirty = true
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => {
    void run()
  }, PUSH_DELAY_MS)
}

async function run(): Promise<void> {
  if (!supabase || !userId || inFlight) return
  inFlight = true
  dirty = false
  const id = userId
  const store = snapshotStore()

  try {
    const progressRows = Object.entries(store.progress).map(([slug, entry]) => ({
      user_id: id,
      slug,
      status: entry.status,
      levels_cleared: entry.levelsCleared,
      attempts: entry.attempts,
      solved_at: entry.solvedAt ? new Date(entry.solvedAt).toISOString() : null,
      best_time_ms: entry.bestTimeMs ?? null,
      design_score: entry.designScore ?? null,
      spent_ms: entry.spentMs ?? 0,
      sessions: entry.sessions ?? 0,
      target_minutes: entry.targetMinutes ?? null,
    }))
    if (progressRows.length) {
      const { error } = await supabase
        .from('problem_progress')
        .upsert(progressRows, { onConflict: 'user_id,slug' })
      if (error) throw new Error(error.message)
    }

    const draftRows = Object.entries(store.drafts).flatMap(([key, code]) => {
      const parsed = splitDraftKey(key)
      if (!parsed || !code) return []
      return [{ user_id: id, slug: parsed.slug, language: parsed.language, code }]
    })
    if (draftRows.length) {
      const { error } = await supabase
        .from('drafts')
        .upsert(draftRows, { onConflict: 'user_id,slug,language' })
      if (error) throw new Error(error.message)
    }

    await pushNewSubmissions(id, store.progress)
  } catch (error) {
    // A failed push is not the user's problem. The rows are still local, and
    // the next local write schedules the same round again.
    console.warn('progress sync failed', error)
  } finally {
    inFlight = false
    if (dirty) schedule()
  }
}

/**
 * Submissions are append only and have no natural key, so the timestamp does
 * the deduplicating: read back what this account already has per problem and
 * insert only the records the server has not seen.
 */
async function pushNewSubmissions(
  id: string,
  progress: Record<string, ProblemProgress>,
): Promise<void> {
  if (!supabase) return

  const { data, error } = await supabase.from('submissions').select('slug, submitted_at')
  if (error) throw new Error(error.message)

  const known = new Set(
    ((data ?? []) as { slug: string; submitted_at: string }[]).map(
      (row) => `${row.slug}@${Date.parse(row.submitted_at)}`,
    ),
  )

  const rows = Object.entries(progress).flatMap(([slug, entry]) =>
    entry.history
      .filter((record) => !known.has(`${slug}@${record.at}`))
      .map((record) => ({
        user_id: id,
        slug,
        submitted_at: new Date(record.at).toISOString(),
        language: record.language,
        status: record.status,
        passed: record.passed,
        total: record.total,
        time_ms: record.timeMs,
        levels_cleared: record.levelsCleared,
        total_levels: record.totalLevels,
        code: record.code ?? null,
      })),
  )

  if (!rows.length) return
  const { error: insertError } = await supabase.from('submissions').insert(rows)
  if (insertError) throw new Error(insertError.message)
}
