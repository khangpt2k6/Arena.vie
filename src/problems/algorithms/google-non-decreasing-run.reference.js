// Two arrays do all the work: ends[i] is the longest non-decreasing run that
// ends at i, starts[i] the longest one that starts at i. Changing or deleting
// nums[i] can only join the run that ends at i - 1 to the one that starts at
// i + 1, so each position is checked in O(1).

const runs = (nums) => {
  const n = nums.length
  const ends = new Array(n).fill(1)
  for (let i = 1; i < n; i += 1) if (nums[i - 1] <= nums[i]) ends[i] = ends[i - 1] + 1
  const starts = new Array(n).fill(1)
  for (let i = n - 2; i >= 0; i -= 1) if (nums[i] <= nums[i + 1]) starts[i] = starts[i + 1] + 1
  return [ends, starts]
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[]} nums
 * @return {number}
 */
var longestRun = function(nums) {
  let best = 1
  let run = 1
  for (let i = 1; i < nums.length; i += 1) {
    run = nums[i - 1] <= nums[i] ? run + 1 : 1
    best = Math.max(best, run)
  }
  return best
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[]} nums
 * @return {number}
 */
var longestRunOneChange = function(nums) {
  const n = nums.length
  if (n <= 2) return n
  const [ends, starts] = runs(nums)
  let best = Math.max(1 + starts[1], ends[n - 2] + 1) // change the first or the last
  for (let i = 1; i < n - 1; i += 1) {
    if (nums[i - 1] <= nums[i + 1]) {
      // nums[i] can become nums[i - 1], which fits between both runs.
      best = Math.max(best, ends[i - 1] + 1 + starts[i + 1])
    } else {
      best = Math.max(best, ends[i - 1] + 1, 1 + starts[i + 1])
    }
  }
  return best
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number[]} nums
 * @return {number}
 */
var longestRunOneDelete = function(nums) {
  const n = nums.length
  const [ends, starts] = runs(nums)
  let best = ends.reduce((a, b) => Math.max(a, b), 1) // deleting nothing
  for (let i = 1; i < n - 1; i += 1) {
    if (nums[i - 1] <= nums[i + 1]) best = Math.max(best, ends[i - 1] + starts[i + 1])
  }
  return best
}
