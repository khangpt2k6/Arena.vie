import type { CompanyTag, Problem } from '../problems/types'

/**
 * Display data for the company tags on problems. A tag means the problem was
 * taken from, or closely mirrors, a round that company runs, and the
 * statement says which report it came from.
 */
export interface CompanyTagInfo {
  id: CompanyTag
  name: string
  logo: string
  /** One line for the filter's tooltip: which rounds the tagged problems cover. */
  rounds: string
}

export const COMPANY_TAGS: Record<CompanyTag, CompanyTagInfo> = {
  gemini: {
    id: 'gemini',
    name: 'Gemini',
    logo: '/logos/company/gemini.svg',
    rounds: 'Technical screen, pair programming on a skeleton, 60 minute OOP round, take-homes',
  },
  hubspot: {
    id: 'hubspot',
    name: 'HubSpot',
    logo: '/logos/company/hubspot.svg',
    rounds: 'CodeSignal 4 level OA, HTTP GET coding round, API take-home, live coding',
  },
  rippling: {
    id: 'rippling',
    name: 'Rippling',
    logo: '/logos/company/rippling.svg',
    rounds: 'HackerRank OA, 60 minute CodePair rounds (LeetCode medium/hard with follow-ups, code must run), practical OOP classics from SDE-1 up',
  },
}

export const ALL_COMPANY_TAGS: CompanyTag[] = Object.keys(COMPANY_TAGS) as CompanyTag[]

export function companiesOf(problem: Problem): CompanyTag[] {
  return problem.companies ?? []
}
