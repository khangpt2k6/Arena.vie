// Pay = basePay * workdays + bonus * (days that follow a workday). In a run of
// w workdays, w - 1 days follow a workday, so the second term is
// workdays - runs. Every flip adds a workday and pay never goes down, so use
// min(k, rest days) flips. The workday count is then fixed, and the only thing
// left to choose is how few runs of work remain. A flip next to a run never
// adds a run; filling a whole gap between two runs removes one. So close the
// shortest gaps first and spend whatever is left next to any run.

/**
 * @param {number} basePay
 * @param {number} bonus
 * @param {string} schedule
 * @param {number} k
 * @return {number}
 */
var maxPay = function(basePay, bonus, schedule, k) {
  const n = schedule.length
  let work = 0
  for (const ch of schedule) if (ch === '1') work += 1
  const flips = Math.min(k, n - work)

  // Lengths of the maximal runs, as [char, length] pairs.
  const runs = []
  for (let i = 0; i < n; ) {
    let j = i
    while (j < n && schedule[j] === schedule[i]) j += 1
    runs.push([schedule[i], j - i])
    i = j
  }

  let blocks
  if (work === 0) {
    // No run to grow: the first flip starts one, the rest extend it.
    blocks = flips > 0 ? 1 : 0
  } else {
    blocks = runs.filter(([ch]) => ch === '1').length
    // Gaps of rest days with work on both sides.
    const gaps = runs
      .filter(([ch], idx) => ch === '0' && idx > 0 && idx < runs.length - 1)
      .map(([, length]) => length)
      .sort((a, b) => a - b)
    let left = flips
    for (const gap of gaps) {
      if (gap > left) break
      left -= gap
      blocks -= 1
    }
  }

  const workdays = work + flips
  return basePay * workdays + bonus * (workdays - blocks)
}
