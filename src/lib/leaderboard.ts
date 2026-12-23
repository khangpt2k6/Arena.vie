import { supabase } from './supabase'
import { avatarFrom, type AvatarBackground, type AvatarFace } from './profile'
import type { Difficulty, Problem } from '../problems/types'
import type { ProblemProgress } from './storage'

/*
 * The leaderboard: who has solved the most, weighed by difficulty.
 *
 * Three sources feed one list. Real accounts come from the `leaderboard` RPC
 * (supabase/migrations/20261110000000_leaderboard.sql), the seed roster in
 * leaderboardSeed.ts fills the board while the site is young, and the person
 * looking is built from the progress their own browser holds, so they are on
 * the board even signed out or before the RPC exists.
 *
 * Every entrant is a list of (slug, solved at) pairs and nothing else. XP, the
 * weekly number and the streak are all derived here, from the same problem
 * registry the rest of the app uses, so a seeded entrant and a real one are
 * scored by exactly the same code.
 */

export const XP: Record<Difficulty, number> = { Easy: 10, Medium: 25, Hard: 50, Advanced: 100 }

const DAY_MS = 86_400_000
export const WEEK_MS = 7 * DAY_MS

export type Solve = readonly [slug: string, at: number]

export interface Entrant {
  id: string
  name: string
  face: AvatarFace
  background: AvatarBackground
  solves: readonly Solve[]
  me?: boolean
  /** From the seed roster rather than an account. */
  seed?: boolean
}

export interface Standing extends Entrant {
  rank: number
  xp: number
  weekXp: number
  solved: number
  byDifficulty: Record<Difficulty, number>
  streak: number
  lastAt: number
}

export type Range = 'week' | 'all'

function dayIndex(at: number): number {
  const date = new Date(at)
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS)
}

/**
 * Days in a row with a solve, ending today or yesterday. Yesterday still
 * counts so a streak does not read as broken before the day's first solve.
 */
export function streakOf(solves: readonly Solve[], now: number): number {
  const days = new Set(solves.map(([, at]) => dayIndex(at)))
  let day = dayIndex(now)
  if (!days.has(day)) day -= 1
  let streak = 0
  while (days.has(day)) {
    streak += 1
    day -= 1
  }
  return streak
}

export function standingOf(
  entrant: Entrant,
  bySlug: ReadonlyMap<string, Problem>,
  now: number,
): Omit<Standing, 'rank'> {
  const byDifficulty: Record<Difficulty, number> = { Easy: 0, Medium: 0, Hard: 0, Advanced: 0 }
  let xp = 0
  let weekXp = 0
  let solved = 0
  let lastAt = 0
  for (const [slug, at] of entrant.solves) {
    // A slug the registry no longer has (merged or dropped) scores nothing.
    const problem = bySlug.get(slug)
    if (!problem) continue
    const points = XP[problem.difficulty]
    solved += 1
    xp += points
    byDifficulty[problem.difficulty] += 1
    if (now - at < WEEK_MS) weekXp += points
    if (at > lastAt) lastAt = at
  }
  return { ...entrant, xp, weekXp, solved, byDifficulty, streak: streakOf(entrant.solves, now), lastAt }
}

/** Sorted and numbered. Ties share nothing: the more recent solver goes first. */
export function rank(
  entrants: readonly Entrant[],
  bySlug: ReadonlyMap<string, Problem>,
  range: Range,
  now: number,
): Standing[] {
  const key = range === 'week' ? 'weekXp' : 'xp'
  return entrants
    .map((entrant) => standingOf(entrant, bySlug, now))
    .sort((a, b) => b[key] - a[key] || b.xp - a.xp || b.lastAt - a.lastAt || a.name.localeCompare(b.name))
    .map((standing, index) => ({ ...standing, rank: index + 1 }))
}

/** The person looking, from what their browser holds. */
export function selfEntrant(
  progress: Record<string, ProblemProgress>,
  profile: { name: string; face: AvatarFace; background: AvatarBackground } | null,
): Entrant {
  const solves: Solve[] = []
  for (const [slug, entry] of Object.entries(progress)) {
    if (entry.status === 'solved') solves.push([slug, entry.solvedAt ?? 0])
  }
  return {
    id: 'me',
    name: profile?.name ?? 'You',
    face: profile?.face ?? null,
    background: profile?.background ?? 'brand',
    solves,
    me: true,
  }
}

interface BoardRow {
  id: string
  name: string | null
  avatar: Record<string, unknown> | null
  solved: [string, number][] | null
  is_me: boolean
}

/** A name for an account that never picked one. The address never leaves the server. */
function anonymousName(id: string): string {
  const number = parseInt(id.slice(0, 6), 16) % 9000
  return `Night owl ${1000 + (Number.isFinite(number) ? number : 0)}`
}

/**
 * Every account with a solve, best first. An empty list when there is no
 * backend, nobody is signed in, or the function has not been deployed yet:
 * the board still draws from the seed roster and the reader's own progress.
 */
export async function fetchBoard(limit = 100): Promise<Entrant[]> {
  if (!supabase) return []
  const { data, error } = await supabase.rpc('leaderboard', { p_limit: limit })
  if (error || !Array.isArray(data)) return []
  return (data as BoardRow[]).map((row) => ({
    id: row.id,
    name: row.name?.trim() || anonymousName(row.id),
    ...avatarFrom(row.avatar),
    solves: (row.solved ?? []).map(([slug, seconds]) => [slug, seconds * 1000] as const),
    me: row.is_me,
  }))
}
