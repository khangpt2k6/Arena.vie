import type { DiffTheme } from '../../problems/diffs/types'

/**
 * Rook, the scripted agent.
 *
 * A live model gives every candidate a different round: one gets a perfect
 * diff, the next gets a broken one, and their scores mean different things.
 * Rook is the same for everyone. Its edits, and its mistakes, are written down
 * here, checked by scripts/check_rook.ts against the real tests, and played
 * back against whatever the candidate's files look like by then.
 *
 * It works through the same tools as the live agent. The reads, the test runs
 * and the diffs are real. Only the thinking is scripted.
 */

/** One change to a file, written so it still fits after the candidate has edited around it. */
export type RookEdit =
  /**
   * Replace a function, method or class, or add it when it is missing.
   * `name` is "to_cents" or "Promo.discount". `code` has no class indentation
   * and carries its own decorators. `after` places a new one.
   */
  | { kind: 'define'; name: string; code: string; after?: string }
  /** Make sure `from <from> import <names>` is there, or `import <name>` when `from` is empty. */
  | { kind: 'imports'; from: string; names: string[] }
  /**
   * Replace the first match of an exact piece of text. Skipped when `unless`
   * is already in the file, or when it is `optional` and the text is gone.
   */
  | { kind: 'swap'; text: string; with: string; unless?: string; optional?: true }
  /** Add to the end of the file. */
  | { kind: 'append'; code: string }
  /** The whole file. */
  | { kind: 'file'; text: string }

export interface RookTake {
  /** Unique in the script, for example "cents-local". */
  id: string
  /** What Rook says above the diff. Sounds the same whether the take is right or wrong. */
  say: string
  /** One line under the file name in the permission prompt. */
  why: string
  /** The one file it changes. */
  path: string
  /** Files read before proposing it, the changed one included when that is natural. */
  read: string[]
  edits: RookEdit[]
  flawed: boolean
  /** What kind of mistake it is, for a flawed take. The merge queue sorts its pull requests the same way. */
  theme?: DiffTheme
  /** Shown in the review only: what was wrong with it, or why it was right. */
  note: string
  /** Text found on the offending line, for a flawed take. */
  culprit?: string
}

/** One thing to get done, with what Rook tries next each time it is turned down. */
export interface RookStep {
  id: string
  /** Each is one diff to one file. The last one is always right. */
  takes: RookTake[]
}

export interface RookStage {
  stage: number
  /** Words in a prompt that mean this stage, lower case, besides "stage 2" itself. */
  cues: string[]
  /** Asked to explain rather than to do. */
  explain: string
  steps: RookStep[]
  /** Said when the stage's visible tests pass. */
  done: string
}

export interface RookScript {
  slug: string
  stages: RookStage[]
}
