import { DESIGN_STAGE_IDS } from '../types'
import type { CompanyTag, DesignStageId, Difficulty, Problem } from '../types'

/** The heading each stage shows. The same for every problem, so it is not authored. */
export const DESIGN_STAGE_TITLE: Record<DesignStageId, string> = {
  requirements: 'Clarify and requirements',
  api: 'API',
  'data-model': 'Data model',
  'high-level': 'High-level design',
  'deep-dive': 'Deep dive',
  'follow-ups': 'Bottlenecks and follow-ups',
}

interface StageDefinition {
  guidance: string
  rubric: string[]
}

/**
 * What one system design round authors. Keyed by stage so a missing stage is
 * a type error rather than a gap somebody notices on the page.
 */
export interface SystemDesignDefinition {
  slug: string
  title: string
  difficulty: Difficulty
  budgetMinutes: number
  companies?: CompanyTag[]
  category: 'design'
  group: 'design'
  topics: string[]
  summary: string
  /** The requirements, as HTML, as the interviewer would paste them. */
  prompt: string
  /** Where this comes from, as HTML: reported versus filled in here. */
  source: string
  stages: Record<DesignStageId, StageDefinition>
  followUps: string[]
  /** The model answer, as HTML. */
  reference: string
  hints: string[]
}

export function defineSystemDesign(definition: SystemDesignDefinition): Problem {
  const { prompt, source, stages, followUps, reference, ...rest } = definition
  return {
    ...rest,
    oopFocus: [],
    description: prompt,
    levels: [],
    editorial: reference,
    starter: {},
    runner: {},
    reference: {},
    loadTests: async () => [],
    systemDesign: {
      prompt,
      source,
      stages: DESIGN_STAGE_IDS.map((id) => ({ id, title: DESIGN_STAGE_TITLE[id], ...stages[id] })),
      followUps,
      reference,
    },
  }
}
