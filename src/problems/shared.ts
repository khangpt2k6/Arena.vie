import { TOPIC_GROUPS } from './types'
import type { Category, Difficulty, Problem, TopicGroupId } from './types'

/**
 * Problems that were dropped because another one already covers them as one
 * of its levels, mapped to that problem. Old links and bookmarks land there
 * instead of on a blank page.
 */
export const MERGED_INTO: Readonly<Record<string, string>> = {
  'rippling-median-sorted-arrays': 'rippling-median-salary',
  'gemini-trading-desks': 'microsoft-number-of-islands',
  'intuit-student-lineup': 'microsoft-course-schedule',
  'gemini-exchange-rates': 'gemini-currency-converter',
  'gemini-order-backlog': 'gemini-matching-engine',
  'autocomplete-system': 'amazon-autocomplete',
  'text-editor-undo': 'document-editor',
}

export const allCategories = [
  'algorithm',
  'javascript',
  'icf',
  'classic',
  'pattern',
  'debug',
  'integration',
  'tutorial',
  'codebase',
  'review',
  'ai',
  'design',
] as const

// A missing category here is invisible at runtime, so make it a build error.
export const _allCategoriesExhaustive: Exclude<Category, (typeof allCategories)[number]> extends never
  ? 1
  : never = 1

export const allDifficulties: Difficulty[] = ['Easy', 'Medium', 'Hard', 'Advanced']

export const allGroupIds: TopicGroupId[] = TOPIC_GROUPS.map((group) => group.id)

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

export function isFreeProblem(problem: Pick<Problem, 'slug' | 'category'>): boolean {
  return FREE_CATEGORIES.has(problem.category) || FREE_OOP.has(problem.slug)
}
