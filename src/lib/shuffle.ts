/**
 * The sequence a shuffle reel shows: `steps` random entries, then the pick,
 * then one more entry for the row under the window once it stops.
 *
 * No entry follows itself, so every step visibly changes the title, and the
 * entry before the pick is never the pick either. `avoid` is what the reel is
 * showing now, so the first step changes it too. With a pool of one there is
 * nothing to vary and the run is that entry throughout.
 */
export function shuffleRun(count: number, pick: number, steps: number, avoid = -1): number[] {
  const other = (not: number) => {
    if (count < 2) return 0
    let next = Math.floor(Math.random() * count)
    while (next === not) next = Math.floor(Math.random() * count)
    return next
  }
  const run: number[] = []
  let last = avoid
  for (let step = 0; step < steps; step += 1) {
    // The last random entry must also differ from the pick it hands over to.
    // A pool of two cannot always manage both, and settles for one repeat.
    let next = other(last)
    if (step === steps - 1 && count > 2) while (next === pick) next = other(last)
    run.push(next)
    last = next
  }
  run.push(pick, other(pick))
  return run
}
