import type { LanguageId } from '../lib/runtime/types'

export type Difficulty = 'Easy' | 'Medium' | 'Hard'

/**
 * `icf` mirrors the multi-level industry coding assessments, `classic` covers
 * the well known object modelling exercises, `pattern` drills a single design
 * pattern until it is muscle memory.
 */
export type Category = 'icf' | 'classic' | 'pattern'

export interface TestCase {
  id: string
  /** Levels build on each other; a level 2 case may rely on level 1 behaviour. */
  level: number
  name: string
  /** Payload handed to the runner as the global TEST_INPUT. */
  input: string
  expected: string
  /** Sample cases are visible and are the ones Run executes. */
  sample: boolean
}

export interface LevelSpec {
  level: number
  title: string
  goal: string
  /** One line for the roadmap. Safe to show before the level unlocks. */
  description: string
  /** Full requirements, as HTML. Hidden until the level is unlocked. */
  statement: string
}

export interface Problem {
  slug: string
  title: string
  difficulty: Difficulty
  category: Category
  topics: string[]
  /** The specific OOP skill this problem is meant to build. */
  oopFocus: string[]
  summary: string
  description: string
  levels: LevelSpec[]
  hints: string[]
  editorial: string
  starter: Partial<Record<LanguageId, string>>
  runner: Partial<Record<LanguageId, string>>
  reference: Partial<Record<LanguageId, string>>
  tests: TestCase[]
  timeoutMs?: number
}

export const CATEGORY_LABEL: Record<Category, string> = {
  icf: 'Multi-level simulation',
  classic: 'Classic OOP design',
  pattern: 'Design pattern drill',
}

export const DIFFICULTY_ORDER: Record<Difficulty, number> = {
  Easy: 0,
  Medium: 1,
  Hard: 2,
}
