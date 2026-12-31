import { buildRunner } from './leetcode'
import { formatReference } from './formats'
import type { Problem, RoundFormat } from './types'

/**
 * A LeetCode format problem dressed as the round its company runs: the
 * generated Python starter swapped in, the runner and reference that go with
 * it. JavaScript keeps the LeetCode shell. See src/problems/formats.ts.
 *
 * Shared by the registry (every problem, for the scripts) and by loadProblem
 * (one problem, for the app), so both hand out the same object.
 */
export function dress(problem: Problem, shell: { format: RoundFormat; python: string } | undefined): Problem {
  const spec = problem.leetcode
  if (!shell || !spec) return problem
  const reference = problem.reference.python
  return {
    ...problem,
    format: shell.format,
    // A pad hands over plain functions, so the analyzer should not ask for a class.
    functional: spec.levels[0].kind === 'function' ? true : problem.functional,
    starter: { ...problem.starter, python: shell.python },
    runner: { ...problem.runner, python: buildRunner(spec, 'python', 1, shell.format, problem.padClass) },
    reference: reference
      ? { ...problem.reference, python: formatReference(shell.format, spec, reference, shell.python) }
      : problem.reference,
  }
}
