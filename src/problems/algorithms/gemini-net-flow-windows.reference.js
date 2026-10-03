// Count contiguous windows of a ledger whose deltas sum to k, LeetCode 560.
// A window from i to j sums to prefix[j + 1] - prefix[i], so at each j the
// question is how many earlier prefixes equal prefix[j + 1] - k. A Map of the
// prefixes seen so far answers that in one lookup.

/**
 * @param {number[]} deltas
 * @param {number} k
 * @return {number}
 */
var countWindows = function(deltas, k) {
  const seen = new Map([[0, 1]]) // the empty prefix, so a window starting at 0 counts
  let running = 0
  let windows = 0
  for (const delta of deltas) {
    running += delta
    windows += seen.get(running - k) ?? 0
    seen.set(running, (seen.get(running) ?? 0) + 1)
  }
  return windows
}
