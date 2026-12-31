import type { Think } from '../ai/loop'
import type { TakeTruth } from '../replay/verdict'
import { rookMove } from './brain'
import type { RookView } from './whose'
import type { RookScript } from './types'

export { rookMove } from './brain'
export { takeOf } from './topic'
export type { RookScript, RookStage, RookStep, RookTake } from './types'

/** Loaded with the round, so a script costs nothing until somebody opens it. */
const SCRIPTS: Record<string, () => Promise<{ rook: RookScript }>> = {
  'ai-ride-fares': () => import('../../problems/codebase/ai-ride-fares/rook'),
  'ai-warehouse-reservations': () => import('../../problems/codebase/ai-warehouse-reservations/rook'),
  'ai-rippling-expense-policy': () => import('../../problems/codebase/ai-rippling-expense-policy/rook'),
  'ai-microsoft-blob-service': () => import('../../problems/codebase/ai-microsoft-blob-service/rook'),
  'ai-servicenow-case-portal': () => import('../../problems/codebase/ai-servicenow-case-portal/rook'),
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
        truths.set(take.id, {
          flawed: take.flawed,
          stage: stage.stage,
          note: take.note,
          ...(take.culprit ? { culprit: take.culprit } : {}),
          ...(take.theme ? { theme: take.theme } : {}),
        })
      }
    }
  }
  return (take) => truths.get(take)
}

/** Long enough to read as work, short enough not to be waited on. */
function pace(move: ReturnType<typeof rookMove>): number {
  const [call] = move.toolCalls
  if (!call) return 700
  return call.function.name === 'write_file' ? 1300 : 450
}

function pause(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const stop = () => {
      clearTimeout(timer)
      reject(new DOMException('Stopped', 'AbortError'))
    }
    if (signal.aborted) return stop()
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', stop)
      resolve()
    }, ms)
    signal.addEventListener('abort', stop, { once: true })
  })
}

/** Rook as the mind behind the shared agent loop. */
export function rookThink(script: RookScript, view: RookView): Think {
  return async (history, signal) => {
    const move = rookMove(script, history, view)
    await pause(pace(move), signal)
    return { ...move, model: 'rook' }
  }
}
