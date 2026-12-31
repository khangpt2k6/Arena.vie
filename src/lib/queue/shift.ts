/** Three minutes on call: the rules of a shift, without the page or the clock on the wall. */
import type { DiffPuzzle } from '../../problems/diffs/types'
import type { Call } from './call'
import { openingTen, shuffled } from './order'
import type { Bank } from './order'
import type { QueueState } from './state'

export const SHIFT_MS = 180_000
/** What sending back a good one costs. */
export const PENALTY_MS = 10_000
/** Bugs merged before the shift is over. */
export const INCIDENTS = 3

export interface Shift {
  startedAt: number
  /** Pull requests handled right, which is the score. */
  handled: number
  /** Good ones sent back. */
  heldUp: number
  /** The bugs that got through, by id. */
  incidents: string[]
}

export function startShift(now: number): Shift {
  return { startedAt: now, handled: 0, heldUp: 0, incidents: [] }
}

export function take(shift: Shift, puzzle: DiffPuzzle, verdict: Call['verdict']): Shift {
  if (verdict === puzzle.verdict) return { ...shift, handled: shift.handled + 1 }
  if (verdict === 'reject') return { ...shift, heldUp: shift.heldUp + 1 }
  return { ...shift, incidents: [...shift.incidents, puzzle.id] }
}

export function timeLeft({ startedAt, heldUp }: Shift, now: number): number {
  return Math.max(0, startedAt + SHIFT_MS - heldUp * PENALTY_MS - now)
}

export function isOver(shift: Shift, now: number): boolean {
  return shift.incidents.length >= INCIDENTS || timeLeft(shift, now) === 0
}

/** Enough that nobody runs dry in three minutes. */
const LENGTH = 100
/** A shift needs this many different ones before it leaves any out. */
const VARIETY = 20

/**
 * The pull requests of one shift. New ones and ones the player has met take
 * turns: only new ones would empty the rated queue in a few shifts, and only
 * old ones would test memory. The first ten stay out until they have been met
 * where they count.
 */
export function shiftDeck(bank: Bank, met: QueueState['met'], seed: string): DiffPuzzle[] {
  const opening = openingTen(bank)
  const spare = bank.filter((puzzle) => puzzle.id in met || !opening.includes(puzzle))
  const pool = spare.length < VARIETY ? bank : spare
  const deck: DiffPuzzle[] = []
  for (let round = 0; pool.length && deck.length < LENGTH; round += 1) {
    const mixed = shuffled(pool, `${seed} ${round}`)
    const fresh = mixed.filter(({ id }) => !(id in met))
    const known = mixed.filter(({ id }) => id in met)
    for (let turn = 0; turn < Math.max(fresh.length, known.length); turn += 1) {
      for (const puzzle of [fresh[turn], known[turn]]) {
        if (puzzle && (puzzle !== deck[deck.length - 1] || pool.length === 1)) deck.push(puzzle)
      }
    }
  }
  return deck
}
