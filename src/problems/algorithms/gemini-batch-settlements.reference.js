// Split a queue of settlements into `days` contiguous batches so the largest
// daily total is as small as possible, LeetCode 410. Binary search the answer:
// for a daily cap, a greedy pass says how many days that cap needs, and that
// count only goes down as the cap goes up.

/**
 * @param {number[]} amounts
 * @param {number} days
 * @return {number}
 */
var minPeakDay = function(amounts, days) {
  const daysNeeded = (cap) => {
    let used = 1
    let today = 0
    for (const amount of amounts) {
      if (today + amount > cap) {
        used += 1
        today = 0
      }
      today += amount
    }
    return used
  }

  // The cap can never be below the largest single settlement, and the whole
  // queue in one day is always enough. Sums stay well under 2^53.
  let low = Math.max(...amounts)
  let high = amounts.reduce((total, amount) => total + amount, 0)
  while (low < high) {
    const mid = Math.floor((low + high) / 2)
    if (daysNeeded(mid) <= days) high = mid
    else low = mid + 1
  }
  return low
}
