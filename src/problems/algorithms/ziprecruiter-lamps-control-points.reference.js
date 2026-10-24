// A lamp [l, r] lights a point p when l <= p <= r. So the lamps lighting p
// are the ones that started at or before p, minus the ones that ended before
// p. Sort the starts and the ends once, then each point is two binary searches.

// The number of items in a sorted array that are < value (strict) or <= value.
const countBelow = (sorted, value, inclusive) => {
  let low = 0
  let high = sorted.length
  while (low < high) {
    const mid = (low + high) >> 1
    if (sorted[mid] < value || (inclusive && sorted[mid] === value)) low = mid + 1
    else high = mid
  }
  return low
}

/**
 * @param {number[][]} lamps
 * @param {number[]} points
 * @return {number[]}
 */
var litLamps = function(lamps, points) {
  const starts = lamps.map(([left]) => left).sort((a, b) => a - b)
  const ends = lamps.map(([, right]) => right).sort((a, b) => a - b)
  return points.map((p) => countBelow(starts, p, true) - countBelow(ends, p, false))
}
