/**
 * Who wrote which part of a file, worked out from the edits that were merged
 * and the files as they are now. Rook must not write over the candidate's
 * work, and has to notice when its own was thrown out.
 */
import { applyEdits, partsOf } from './edits'
import type { Answer } from './topic'
import type { RookStep } from './types'

export interface RookView {
  read(path: string): string | undefined
  /** The file as the round handed it out. */
  starter(path: string): string | undefined
}

/** A moment Rook knows what a file said: what it should have said, and what it did. */
interface Sighting {
  at: number
  expected: string | undefined
  found: string | undefined
  /** The file was put back to how it started, some time before. */
  reset: boolean
}

/** The files a step may write to, each with the edit that comes closest to right there. */
const placesOf = (step: RookStep) => new Map(step.takes.map((take) => [take.path, take]))

export function whoseWork(answers: readonly Answer[], view: RookView) {
  const seen = new Map<string, Sighting[]>()

  function sightings(path: string): Sighting[] {
    const known = seen.get(path)
    if (known) return known
    const first = view.starter(path)
    let last = first
    const all: Sighting[] = []
    for (const { yes, take, wanted, at } of answers) {
      if (!yes || take.path !== path) continue
      const onTop = applyEdits(last, take.edits)
      const afresh = applyEdits(first, take.edits)
      const reset = wanted === afresh && afresh !== onTop
      all.push({ at, expected: (reset ? afresh : onTop) ?? last, found: wanted, reset })
      last = wanted
    }
    const now = view.read(path)
    all.push({ at: Infinity, expected: last, found: now, reset: now === first && now !== last })
    seen.set(path, all)
    return all
  }

  const sinceReset = (path: string): Sighting[] => {
    const all = sightings(path)
    const reset = all.filter((sight) => sight.reset).at(-1)
    return reset ? all.slice(all.indexOf(reset) + 1) : all
  }

  return {
    /** Merged, and gone again: the file was put back to how it started, or what the step wrote was taken out. */
    thrownOut({ yes, step, take, at }: Answer): boolean {
      const { path, edits } = placesOf(step).get(take.path)!
      const later = sightings(path).filter((sight) => sight.at > at)
      const now = partsOf(view.read(path), edits)
      const removed = ({ expected, found }: Sighting) => partsOf(expected, edits).some((part, index) => part && !partsOf(found, edits)[index] && !now[index])
      return yes && later.some((sight) => sight.reset || removed(sight))
    },

    /** Whether the candidate changed the part a step is about, after a point in the conversation. */
    byHand(step: RookStep, since = -1): boolean {
      return [...placesOf(step).values()].some(({ path, edits }) =>
        sinceReset(path).some((sight) => sight.at > since && partsOf(sight.expected, edits).join() !== partsOf(sight.found, edits).join()),
      )
    },

    /** Whether the candidate wrote anything at all in a file. */
    touched: (path: string) => sinceReset(path).some((sight) => sight.expected !== sight.found),
  }
}
