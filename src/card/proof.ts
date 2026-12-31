/** Stands in for lib/queue/proof in the card, where there is no Python to run. scripts/check_diffs.ts makes sure of what is recorded. */
import type { Proof } from '../lib/queue/proof'
import type { DiffPuzzle } from '../problems/diffs/types'

export type { Proof }

export async function runProof({ proof, verdict }: DiffPuzzle, onLoaded: () => void): Promise<Proof> {
  onLoaded()
  return { rook: proof.got, ms: null, note: 'Results on record', ...(verdict === 'reject' ? { fixed: proof.want } : {}) }
}
