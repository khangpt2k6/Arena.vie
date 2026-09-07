import { useEffect, useState } from 'react'
import type { Problem, TestCase } from '../problems/types'

/**
 * A problem's suite, once it has arrived.
 *
 * Cases are the bulk of this app's download, 988 of them across the set, so a
 * problem module imports its own on demand rather than at load. That makes
 * every reader of them asynchronous, and this is the one place that waiting
 * lives: an empty array until the import resolves, then the whole suite.
 *
 * The import cache does the deduplicating, so mounting three panels that each
 * want the same suite fetches it once.
 */
export function useTests(problem: Problem | undefined): TestCase[] {
  const [tests, setTests] = useState<TestCase[]>([])

  useEffect(() => {
    if (!problem) {
      setTests([])
      return
    }
    let live = true
    setTests([])
    problem.loadTests().then(
      (loaded) => {
        if (live) setTests(loaded)
      },
      () => {
        // A suite that fails to load leaves the page readable and unrunnable,
        // which is the same state a missing runtime leaves it in.
        if (live) setTests([])
      },
    )
    return () => {
      live = false
    }
  }, [problem])

  return tests
}
