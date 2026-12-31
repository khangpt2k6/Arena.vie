/** What the server and the card have to agree on. */
import type { DiffPuzzle } from '../problems/diffs/types'

export const SITE = 'https://arenaofoop.vercel.app'

/** The page the card is, as a host asks for it. */
export const CARD_URI = 'ui://arena-vie/pull-request.html'

/**
 * Where a tool result carries the whole pull request, answer included. A host
 * hands `_meta` to the card and keeps it from the model, so the model cannot
 * give away what the person has not found out yet.
 */
export const PULL_REQUEST_KEY = 'arena-vie/pull-request'

export interface Dealt {
  puzzle: DiffPuzzle
  /** The day it is the daily of. */
  day?: string
  /** When it was dealt, if the server had to guess the day. The card knows the one where the person is. */
  guessedAt?: number
}

/** The arguments of next_pull_request. */
export interface NextArgs {
  /** Ids of the ones that have been judged. */
  seen?: string[]
  /** About how hard. */
  rating?: number
}

export function readDealt(meta: Record<string, unknown> | undefined): Dealt | null {
  const dealt = meta?.[PULL_REQUEST_KEY] as Dealt | undefined
  return typeof dealt?.puzzle?.id === 'string' && typeof dealt.puzzle.after === 'string' ? dealt : null
}
