// Intervals three ways: merge an unsorted list, insert one interval into a
// list that is already merged, then find the bytes of a blob no write covered.
// The first is a sort and one pass; the other two are one pass each.

const byStart = (a, b) => a[0] - b[0] || a[1] - b[1]

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[][]} intervals
 * @return {number[][]}
 */
var merge = function(intervals) {
  const merged = []
  for (const [start, end] of [...intervals].sort(byStart)) {
    // Sorted by start, so only the last merged interval can overlap.
    const last = merged[merged.length - 1]
    if (last && start <= last[1]) {
      last[1] = Math.max(last[1], end)
    } else {
      merged.push([start, end])
    }
  }
  return merged
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[][]} intervals
 * @param {number[]} newInterval
 * @return {number[][]}
 */
var insert = function(intervals, newInterval) {
  // The list is sorted and disjoint: copy what ends before the new one,
  // swallow what overlaps it, copy what starts after it. No sort needed.
  let [start, end] = newInterval
  const result = []
  let i = 0
  while (i < intervals.length && intervals[i][1] < start) {
    result.push([...intervals[i]])
    i += 1
  }
  while (i < intervals.length && intervals[i][0] <= end) {
    start = Math.min(start, intervals[i][0])
    end = Math.max(end, intervals[i][1])
    i += 1
  }
  result.push([start, end])
  while (i < intervals.length) {
    result.push([...intervals[i]])
    i += 1
  }
  return result
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number[][]} ranges
 * @param {number} size
 * @return {number[][]}
 */
var missingRanges = function(ranges, size) {
  // Walk the writes by start and keep the first byte nothing has covered
  // yet. A write that starts past it leaves a gap. Never touches the bytes
  // themselves, so a 10^9 byte blob costs the same as a small one.
  const gaps = []
  let nextFree = 0
  for (const [start, end] of [...ranges].sort(byStart)) {
    if (start > nextFree) gaps.push([nextFree, start - 1])
    nextFree = Math.max(nextFree, end + 1)
  }
  if (nextFree < size) gaps.push([nextFree, size - 1])
  return gaps
}
