/** Settles a pull request by running its proof here, in the browser. */
import { filesOf, fixedText } from '../../problems/diffs/types'
import type { DiffPuzzle } from '../../problems/diffs/types'
import { getRuntime } from '../runtime'

export interface Proof {
  /** What the call gives on the code as Rook wrote it. */
  rook: string
  /** The same call with the fix in, for a diff that needs one. */
  fixed?: string
  /** How long the first one took here. Null when Python did not load and these are the recorded results. */
  ms: number | null
  /** What to say about recorded results, where that is not for want of Python. */
  note?: string
}

/** The engine stops an endless loop on its own. This is for a worker that hangs. */
const LIMIT_MS = 15_000

export async function runProof(puzzle: DiffPuzzle, onLoaded: () => void): Promise<Proof> {
  const { setup, call, want, got } = puzzle.proof
  const needsFix = puzzle.verdict === 'reject'
  try {
    const python = getRuntime('python')
    const run = (text: string) => python.engine!<string>('prove', { files: filesOf(puzzle, text), setup, call }, LIMIT_MS)
    await python.ensureReady()
    onLoaded()
    const started = performance.now()
    const rook = await run(puzzle.after)
    const ms = performance.now() - started
    return { rook, ms, ...(needsFix ? { fixed: await run(fixedText(puzzle)) } : {}) }
  } catch {
    return { rook: got, ms: null, ...(needsFix ? { fixed: want } : {}) }
  }
}
