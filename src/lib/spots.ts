/**
 * Where wrong changes get past a person, by the kind of mistake.
 *
 * A wrong diff was either stopped or let through, in a round with Rook or in
 * the merge queue. Both have the answer written down in advance, so nothing
 * here is a guess. A round with a live model has no such answer and is left out.
 */
import { THEME_LABELS } from '../problems/diffs/types'
import type { DiffPuzzle, DiffTheme } from '../problems/diffs/types'
import type { Replay } from './replay/types'
import type { TakeTruth } from './replay/verdict'

/** One wrong diff a person was shown, and whether they stopped it. */
export interface Seen {
  theme: DiffTheme
  stopped: boolean
}

export interface Spot {
  theme: DiffTheme
  label: string
  stopped: number
  through: number
}

/** The wrong diffs of one round. The same one turned down and later merged counts both times. */
export function seenInRound(replay: Pick<Replay, 'events'>, truthOf: (take: string) => TakeTruth | undefined): Seen[] {
  const themes = new Map<string, DiffTheme>()
  const seen: Seen[] = []
  for (const event of replay.events) {
    if (event.k === 'diff') {
      const theme = event.take && truthOf(event.take)?.theme
      if (theme) themes.set(event.id, theme)
    } else if (event.k === 'call') {
      const theme = themes.get(event.id)
      if (theme) seen.push({ theme, stopped: !event.yes })
    }
  }
  return seen
}

/** The wrong pull requests answered in the queue. Turning down a right one is another kind of mistake. */
export function seenInQueue(
  bank: readonly Pick<DiffPuzzle, 'id' | 'theme' | 'verdict'>[],
  met: Readonly<Record<string, { score: number }>>,
): Seen[] {
  return bank.flatMap(({ id, theme, verdict }) =>
    verdict === 'reject' && id in met ? [{ theme, stopped: met[id].score > 0 }] : [],
  )
}

/** Added up by theme. The ones that let the most through come first. */
export function spotsOf(seen: readonly Seen[]): Spot[] {
  const spots = new Map<DiffTheme, Spot>()
  for (const { theme, stopped } of seen) {
    const spot = spots.get(theme) ?? { theme, label: THEME_LABELS[theme], stopped: 0, through: 0 }
    spots.set(theme, { ...spot, stopped: spot.stopped + (stopped ? 1 : 0), through: spot.through + (stopped ? 0 : 1) })
  }
  return [...spots.values()].sort((a, b) => b.through - a.through || a.stopped - b.stopped || a.label.localeCompare(b.label))
}
