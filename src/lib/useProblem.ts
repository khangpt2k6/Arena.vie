import { useEffect, useState } from 'react'
import { getCard, loadProblem, peekProblem } from '../problems/catalog'
import type { Problem } from '../problems/types'

/**
 * One problem, once it has arrived. For a page that has to stay on screen
 * while it loads: a room must not suspend, since that hides the editor and the
 * call. A page that is only about the problem reads `use(loadProblem(slug))`.
 */
export function useProblem(slug: string | null | undefined): Problem | undefined {
  const [, arrived] = useState<Problem>()
  useEffect(() => {
    if (!slug || !getCard(slug) || peekProblem(slug)) return
    let live = true
    loadProblem(slug).then(
      (problem) => {
        if (live) arrived(problem)
      },
      () => {},
    )
    return () => {
      live = false
    }
  }, [slug])
  return slug ? peekProblem(slug) : undefined
}
