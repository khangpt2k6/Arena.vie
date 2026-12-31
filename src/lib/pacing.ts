import type { LevelSpec, Problem } from '../problems/types'

/** The one line every stretch marker carries, so the wording stays the same everywhere. */
export const STRETCH_NOTE = 'Interviewers usually only talk this through. Code it for extra practice.'

export function stretchLevels(problem: Problem): LevelSpec[] {
  return problem.levels.filter((level) => level.stretch)
}

/**
 * How many levels the interview expects you to code. Stretch levels always
 * come after every core level (`scripts/check_budget.py` holds that), so
 * clearing this many levels means the core is done.
 */
export function coreLevelCount(problem: { levels: readonly Pick<LevelSpec, 'stretch'>[] }): number {
  return problem.levels.filter((level) => !level.stretch).length
}

export interface PacingStep {
  label: string
  minutes: number
}

/**
 * A plan for spending a round of `budget` minutes: clarify, pick an approach,
 * code, test, then leave a few minutes for follow-ups, which is where a stretch
 * level gets talked through. A 60 minute round comes out as 5, 5, 35, 10, 5.
 */
export function pacingFor(budget: number): PacingStep[] {
  const test = budget >= 55 ? 10 : 5
  const fixed = 5 + 5 + test + 5
  return [
    { label: 'Clarify', minutes: 5 },
    { label: 'Approach', minutes: 5 },
    { label: 'Code', minutes: Math.max(budget - fixed, 10) },
    { label: 'Test', minutes: test },
    { label: 'Follow-ups', minutes: 5 },
  ]
}

/** Whether a problem is long enough, or split enough, that a pacing plan helps. */
export function showsPacing(problem: Problem): boolean {
  return problem.budgetMinutes > 40 || stretchLevels(problem).length > 0
}
