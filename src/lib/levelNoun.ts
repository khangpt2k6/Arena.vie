import type { Category } from '../problems/types'

/**
 * What one stage of a tiered problem is called on screen. A classic design
 * problem is a part and its follow-up, the way the real round runs it, a
 * tutorial has steps, and everything else has levels.
 */
export function levelNoun(category: Category): 'Part' | 'Step' | 'Level' {
  if (category === 'classic') return 'Part'
  if (category === 'tutorial') return 'Step'
  return 'Level'
}
