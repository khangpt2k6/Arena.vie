import type { Category, Problem } from '../problems/types'
import { useAuth } from './auth'
import { usePlan } from './plan'
import { isSupabaseConfigured } from './supabase'

/**
 * Whether somebody without an account can edit, run and submit. Their work
 * stays in this browser until they sign in, and comes with them when they do.
 * Turn it off to put the sign in card back over the editor.
 */
export const GUESTS_CAN_CODE = true

/** Whether this reader has to sign in before touching code. */
export function useSignInWall(): boolean {
  const { session } = useAuth()
  return !GUESTS_CAN_CODE && isSupabaseConfigured && !session
}

/**
 * What the free plan opens: every algorithms problem and these ten classic
 * OOP problems, the best known of the track. Everything else,
 * company tags and the companies page included, needs VIP. The interview
 * rooms are free whatever the problem in them.
 *
 * This decides what the app shows, not what the bundle contains. The
 * statements ship with the build, so the lock is a paywall, not a secret.
 */
export const FREE_OOP: ReadonlySet<string> = new Set([
  'shopping-cart',
  'hit-counter',
  'leaderboard',
  'tic-tac-toe',
  'lru-cache',
  'time-based-kv-store',
  'underground-system',
  'parking-lot',
  'meeting-scheduler',
  'mini-twitter',
])

export const FREE_CATEGORIES: ReadonlySet<Category> = new Set(['algorithm'])

export function isFreeProblem(problem: Problem): boolean {
  return FREE_CATEGORIES.has(problem.category) || FREE_OOP.has(problem.slug)
}

/** The VIP flag, false while it loads. */
export function useVip(): boolean {
  return usePlan().vip
}

/** Whether this reader may open a problem: VIP, or a free one. */
export function useCanOpen(): (problem: Problem) => boolean {
  const vip = useVip()
  return (problem) => vip || isFreeProblem(problem)
}
