// Try every employee as the core. The team is then everyone whose hours
// overlap the core's, and the only people left out are the ones who went home
// before the core arrived and the ones who arrive after the core has left.
// Nobody is in both groups, so with the start times and the end times sorted
// once, two binary searches count them for each core.

// How many entries of the ascending list are smaller than value.
function countBelow(sorted, value) {
  let lo = 0
  let hi = sorted.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (sorted[mid] < value) lo = mid + 1
    else hi = mid
  }
  return lo
}

/**
 * @param {number[]} startTime
 * @param {number[]} endTime
 * @return {number}
 */
var maxTeamSize = function(startTime, endTime) {
  const starts = [...startTime].sort((a, b) => a - b)
  const ends = [...endTime].sort((a, b) => a - b)
  const people = starts.length
  let best = 0
  for (let i = 0; i < people; i++) {
    const leftBefore = countBelow(ends, startTime[i]) // end < start
    const arriveAfter = people - countBelow(starts, endTime[i] + 1) // start > end
    best = Math.max(best, people - leftBefore - arriveAfter)
  }
  return best
}
