import { overheatController } from './icf/overheat-controller'
import type { Category, Difficulty, Problem } from './types'

export const problems: Problem[] = [overheatController]

export const problemsBySlug = new Map(problems.map((problem) => [problem.slug, problem]))

export function getProblem(slug: string): Problem | undefined {
  return problemsBySlug.get(slug)
}

export const allTopics: string[] = [
  ...new Set(problems.flatMap((problem) => problem.topics)),
].sort((a, b) => a.localeCompare(b, 'vi'))

export const allCategories: Category[] = ['icf', 'classic', 'pattern']

export const allDifficulties: Difficulty[] = ['Easy', 'Medium', 'Hard']

export * from './types'
