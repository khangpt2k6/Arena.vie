import type { CompanyTag, Difficulty } from '../../problems/types'
import { LANDING_FACTS } from './facts.gen'

export interface SampleFacts {
  title: string
  difficulty: Difficulty
  budgetMinutes: number
}

export interface LandingStats {
  /** Counted over the list a new visitor sees, which leaves the rarely asked set out. */
  byCompany: Partial<Record<CompanyTag, number>>
  samples: Record<string, SampleFacts>
  /** Each company's rounds in order, "Online assessment, 60 min". */
  loops: Partial<Record<CompanyTag, string[]>>
}

/** The few facts the landing page reads from the problems, generated so it never downloads them. */
export function useLandingStats(): LandingStats | null {
  return LANDING_FACTS
}
