import type { Category, Problem } from '../problems/types'
import { usePlan } from './plan'

/**
 * What the free plan opens: every algorithms problem and these ten classic
 * OOP problems, the first ten of the track in catalog order. Everything else,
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
