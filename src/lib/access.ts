import { FREE_CATEGORIES, FREE_OOP, isFreeProblem } from '../problems/shared'
import type { Problem } from '../problems/types'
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

export { FREE_CATEGORIES, FREE_OOP, isFreeProblem }

/** The VIP flag, false while it loads. */
export function useVip(): boolean {
  return usePlan().vip
}

/** Whether this reader may open a problem: VIP, or a free one. */
export function useCanOpen(): (problem: Pick<Problem, 'slug' | 'category'>) => boolean {
  const vip = useVip()
  return (problem) => vip || isFreeProblem(problem)
}
