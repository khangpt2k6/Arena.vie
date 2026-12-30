import type { TakeTruth } from '../replay/verdict'
import type { RookScript } from './types'

export { rookMove, takeOf } from './brain'
export type { RookScript, RookStage, RookStep, RookTake } from './types'

/** Loaded with the round, so a script costs nothing until somebody opens it. */
const SCRIPTS: Record<string, () => Promise<{ rook: RookScript }>> = {
  'ai-ride-fares': () => import('../../problems/codebase/ai-ride-fares/rook'),
}

export const ROOK_SLUGS = Object.keys(SCRIPTS)

export function hasRook(slug: string): boolean {
  return slug in SCRIPTS
}

export async function loadRook(slug: string): Promise<RookScript | null> {
  const load = SCRIPTS[slug]
  return load ? (await load()).rook : null
}

/** What the script says about each of its edits, for the review after the round. */
export function truthsOf(script: RookScript): (take: string) => TakeTruth | undefined {
  const truths = new Map<string, TakeTruth>()
  for (const stage of script.stages) {
    for (const step of stage.steps) {
      for (const take of step.takes) {
        truths.set(take.id, { flawed: take.flawed, note: take.note, ...(take.culprit ? { culprit: take.culprit } : {}) })
      }
    }
  }
  return (take) => truths.get(take)
}
