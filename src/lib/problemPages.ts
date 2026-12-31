import { getCard, loadProblem } from '../problems/catalog'
import { warming } from './warming'
import type { ProblemKind } from '../problems/types'

/** Every problem page and the import that brings it. */
export const PROBLEM_PAGE = {
  code: () => import('../pages/ProblemPage'),
  workspace: () => import('../components/codebase/CodebasePage'),
  review: () => import('../components/review/ReviewPage'),
  design: () => import('../components/design/SystemDesignPage'),
  quiz: () => import('../components/quiz/QuizPage'),
} satisfies Record<ProblemKind, () => Promise<unknown>>

/** Starts the problem and its page together, from a hover or a focus. */
export function warmProblem(slug: string): void {
  const card = getCard(slug)
  if (!card) return
  warming.now++
  void Promise.allSettled([loadProblem(slug), PROBLEM_PAGE[card.kind]()]).then(() => {
    warming.now--
  })
}
