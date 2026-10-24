// Both levels add to a contiguous segment, and both reduce to the gaps
// between neighbours. An operation on [l, r] only changes two of those gaps,
// so the answer is a sum over the gaps in one pass.

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[]} power
 * @return {number}
 */
var minPowerAdded = function(power) {
  // Every drop power[i - 1] > power[i] has to be paid for once. Adding x to
  // the whole suffix from i closes that drop and opens no other.
  let total = 0
  for (let i = 1; i < power.length; i++) {
    if (power[i] < power[i - 1]) total += power[i - 1] - power[i]
  }
  return total
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[]} target
 * @return {number}
 */
var minUpgradeRounds = function(target) {
  // Each rise over the previous server needs that many new rounds that start
  // here. A fall needs none: rounds that already cover the previous server
  // can stop early.
  let rounds = 0
  let previous = 0
  for (const value of target) {
    if (value > previous) rounds += value - previous
    previous = value
  }
  return rounds
}
