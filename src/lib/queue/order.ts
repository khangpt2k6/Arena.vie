/**
 * Which pull request comes up next.
 *
 * Everything here is worked out from the bank and from what the player has
 * met, never from a random number: a reload shows the same pull request
 * again, and two people at the same desk get the same first ten.
 */
import type { DiffPuzzle } from '../../problems/diffs/types'
import type { Met } from './state'

export type Bank = readonly DiffPuzzle[]
type Seen = Readonly<Record<string, Met>>

/** A number from 0 up to 1, always the same one for the same text. */
export function dice(text: string): number {
  let hash = 2166136261
  for (const char of text) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
  // Texts that differ in one letter come out of the loop close together. This pulls them apart.
  hash = Math.imul(hash ^ (hash >>> 16), 2246822507)
  hash = Math.imul(hash ^ (hash >>> 13), 3266489909)
  return ((hash ^ (hash >>> 16)) >>> 0) / 2 ** 32
}

/** The bank in an order of its own for every seed. */
export function shuffled(bank: Bank, seed: string): DiffPuzzle[] {
  return bank
    .map((puzzle) => ({ puzzle, at: dice(`${seed} ${puzzle.id}`) }))
    .sort((a, b) => a.at - b.at || (a.puzzle.id < b.puzzle.id ? -1 : 1))
    .map(({ puzzle }) => puzzle)
}

export function cheapest(bank: Bank, cost: (puzzle: DiffPuzzle) => number): DiffPuzzle | undefined {
  let best: DiffPuzzle | undefined
  let least = Infinity
  for (const puzzle of bank) {
    const price = cost(puzzle)
    if (price < least) [best, least] = [puzzle, price]
  }
  return best
}

/**
 * The first ten places: the right answer, and about how hard. Three easy ones,
 * then a climb that finds out where somebody stands. Five are fine and five
 * are not, in an order nobody can guess from.
 */
const OPENING: [DiffPuzzle['verdict'], number][] = [
  ['reject', 950],
  ['merge', 950],
  ['merge', 1000],
  ['reject', 1150],
  ['reject', 1250],
  ['merge', 1200],
  ['reject', 1350],
  ['merge', 1350],
  ['merge', 1450],
  ['reject', 1550],
]

/** What another pull request on a theme already used costs, in rating points. */
const SAME_THEME = 120

/** The ten everybody starts with. Fewer when the bank is smaller. */
export function openingTen(bank: Bank): DiffPuzzle[] {
  const picked: DiffPuzzle[] = []
  for (const [verdict, rating] of OPENING) {
    const next = cheapest(
      bank.filter((puzzle) => !picked.includes(puzzle)),
      (puzzle) =>
        Math.abs(puzzle.rating - rating) +
        SAME_THEME * picked.filter((entry) => entry.theme === puzzle.theme).length +
        (puzzle.verdict === verdict ? 0 : 10_000),
    )
    if (next) picked.push(next)
  }
  return picked
}

/** How far above or below the player's own rating the next one is looked for. */
const SPREAD = 150

/** The next one this player has not met, or null once they have met them all. */
export function nextUp(bank: Bank, met: Seen, rating: number): DiffPuzzle | null {
  const fresh = (puzzle: DiffPuzzle) => !(puzzle.id in met)
  // A bank that has grown has another first ten. Whoever is past ten has no use for them.
  const isNew = Object.values(met).filter(({ rated }) => rated).length < OPENING.length
  const first = isNew && openingTen(bank).find(fresh)
  if (first) return first
  const left = bank.filter(fresh)
  const target = rating + SPREAD * (2 * dice(`${left.length} left at ${Math.round(rating)}`) - 1)
  return cheapest(left, (puzzle) => Math.abs(puzzle.rating - target)) ?? null
}

/** Wrong calls not put right since, the one answered longest ago first. */
export function missed(bank: Bank, met: Seen): DiffPuzzle[] {
  return bank
    .filter(({ id }) => id in met && (met[id].again ?? met[id].score) === 0)
    .sort((a, b) => met[a.id].at - met[b.id].at)
}
