// Greedy over both lists sorted ascending: each fish, smallest first, takes
// the smallest bait that still has a use left, if that bait is small enough.
// A bait too big for this fish may still fit a bigger one later, so it
// waits; a fish that even the smallest bait left does not fit is skipped.

const USES_PER_BAIT = 3

/**
 * @param {number[]} fish
 * @param {number[]} baits
 * @return {number}
 */
var maxFishCaught = function(fish, baits) {
  const sortedBaits = [...baits].sort((a, b) => a - b)
  let caught = 0
  let bait = 0
  let usesLeft = USES_PER_BAIT
  for (const size of [...fish].sort((a, b) => a - b)) {
    if (bait < sortedBaits.length && sortedBaits[bait] < size) {
      caught += 1
      usesLeft -= 1
      if (usesLeft === 0) {
        bait += 1
        usesLeft = USES_PER_BAIT
      }
    }
  }
  return caught
}
