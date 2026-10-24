import research from './research.json'

/**
 * What SWE intern and new-grad postings ask for, per company, next to what the
 * company runs. Researched from the official postings and engineering blogs;
 * `research.json` is the record, including the postings each entry came from.
 */

export const CATEGORIES = ['Big Tech', 'AI', 'Quant', 'Fintech', 'Data & Infra', 'Consumer', 'Hardware & Defense'] as const
export type CompanyCategory = (typeof CATEGORIES)[number]

export interface Posting {
  found: boolean
  cycle?: string
  required?: string[]
  preferred?: string[]
  url?: string
}

export interface Company {
  name: string
  slug: string
  domain: string
  category: CompanyCategory
  need: string[]
  stack: string[]
  niche: string[]
  summary: string
  evidence: 'A' | 'B' | 'C'
  intern: Posting
  newGrad: Posting
  sources: string[]
}

interface Row {
  company: string
  domain: string
  intern: Posting
  new_grad: Posting
  need: string[]
  core_stack: string[]
  niche: string[]
  summary: string
  evidence: string
  sources: string[]
}

const CATEGORY: Record<string, CompanyCategory> = {
  Amazon: 'Big Tech', Google: 'Big Tech', Microsoft: 'Big Tech', Meta: 'Big Tech', Apple: 'Big Tech', Netflix: 'Big Tech',
  Nvidia: 'Big Tech', Adobe: 'Big Tech', Salesforce: 'Big Tech', LinkedIn: 'Big Tech', Intuit: 'Big Tech',
  OpenAI: 'AI', Anthropic: 'AI', 'Scale AI': 'AI',
  'Jane Street': 'Quant', 'Citadel / Citadel Securities': 'Quant', 'Two Sigma': 'Quant', 'Hudson River Trading': 'Quant',
  Optiver: 'Quant', 'IMC Trading': 'Quant',
  Stripe: 'Fintech', Coinbase: 'Fintech', Robinhood: 'Fintech', Ramp: 'Fintech', Gusto: 'Fintech', Rippling: 'Fintech',
  BlackRock: 'Fintech',
  Cloudflare: 'Data & Infra', Datadog: 'Data & Infra', Snowflake: 'Data & Infra', Confluent: 'Data & Infra',
  MongoDB: 'Data & Infra', Databricks: 'Data & Infra', Palantir: 'Data & Infra',
  Uber: 'Consumer', DoorDash: 'Consumer', Airbnb: 'Consumer', Roblox: 'Consumer', Figma: 'Consumer',
  Tesla: 'Hardware & Defense', SpaceX: 'Hardware & Defense', Anduril: 'Hardware & Defense',
}

const slugOf = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

export const companies: Company[] = (research as Row[])
  .map((row) => ({
    name: row.company,
    slug: slugOf(row.company),
    domain: row.domain,
    category: CATEGORY[row.company] ?? 'Big Tech',
    need: row.need,
    stack: row.core_stack.filter((tech) => !row.need.includes(tech)),
    niche: row.niche,
    summary: row.summary,
    evidence: (row.evidence as Company['evidence']) ?? 'B',
    intern: row.intern,
    newGrad: row.new_grad,
    sources: row.sources,
  }))
  .sort(
    (a, b) =>
      CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category) || a.name.localeCompare(b.name),
  )
