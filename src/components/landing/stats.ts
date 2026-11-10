import { useEffect, useState } from 'react'
import { ALL_COMPANY_TAGS, companiesOf } from '../../data/companyTags'
import { isAdvanced } from '../../problems/tiers'
import type { CompanyTag, Difficulty } from '../../problems/types'

/*
 * The handful of facts the landing page reads from the problem registry.
 *
 * The registry is most of the app's weight: every statement, starter and test
 * file. Importing it here would make a visitor download all of it before the
 * hero could paint, so it arrives through a dynamic import after first paint
 * instead. That same chunk is what "Start practicing" needs next, so the
 * download is not wasted, only moved out of the way.
 */

export interface SampleFacts {
  title: string
  difficulty: Difficulty
  budgetMinutes: number
}

export interface LandingStats {
  total: number
  /** The algorithms track, which is all on the free plan. */
  algorithms: number
  /** AI-assisted repository rounds, the ones the hero is about. */
  ai: number
  /** Counted over the list a new visitor sees, which leaves the advanced set out. */
  byCompany: Partial<Record<CompanyTag, number>>
  samples: Record<string, SampleFacts>
}

let pending: Promise<LandingStats> | null = null

export function loadLandingStats(): Promise<LandingStats> {
  pending ??= import('../../problems').then(({ problems }) => {
    const shown = problems.filter((problem) => !isAdvanced(problem))
    const byCompany: Partial<Record<CompanyTag, number>> = {}
    for (const id of ALL_COMPANY_TAGS) {
      byCompany[id] = shown.filter((problem) => companiesOf(problem).includes(id)).length
    }
    const samples: Record<string, SampleFacts> = {}
    for (const problem of problems) {
      samples[problem.slug] = {
        title: problem.title,
        difficulty: problem.difficulty,
        budgetMinutes: problem.budgetMinutes,
      }
    }
    const algorithms = problems.filter((problem) => problem.category === 'algorithm').length
    const ai = problems.filter((problem) => problem.category === 'ai').length
    return { total: problems.length, algorithms, ai, byCompany, samples }
  })
  return pending
}

/** Null until the registry has loaded; the sections render a quiet stand-in until then. */
export function useLandingStats(): LandingStats | null {
  const [stats, setStats] = useState<LandingStats | null>(null)
  useEffect(() => {
    let live = true
    loadLandingStats()
      .then((value) => {
        if (live) setStats(value)
      })
      .catch(() => {
        // A failed chunk leaves the stand-ins in place. Nothing on the page depends on it.
        pending = null
      })
    return () => {
      live = false
    }
  }, [])
  return stats
}
