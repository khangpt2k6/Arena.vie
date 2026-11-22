// House Robber with two running totals, then Delete and Earn, which is the
// same DP run over the values instead of the positions, then the same street
// bent into a circle, which is the row DP run twice.

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[]} nums
 * @return {number}
 */
var rob = function(nums) {
  // skip: best total that leaves the previous house alone.
  // take: best total so far, the previous house possibly taken.
  let skip = 0
  let take = 0
  for (const x of nums) {
    const next = Math.max(take, skip + x)
    skip = take
    take = next
  }
  return take
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[]} nums
 * @return {number}
 */
var deleteAndEarn = function(nums) {
  // Taking a value once means taking every copy of it, and it rules out
  // its two neighbours: house robber over the values 0..max.
  const top = Math.max(...nums)
  const earn = new Array(top + 1).fill(0)
  for (const x of nums) earn[x] += x
  return rob(earn)
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number[]} nums
 * @return {number}
 */
var robCircle = function(nums) {
  // The first and last houses are neighbours now, so at least one of them is
  // skipped. Solve the row without the last house and the row without the
  // first, and keep the better one.
  if (nums.length === 1) return nums[0]
  return Math.max(rob(nums.slice(0, -1)), rob(nums.slice(1)))
}
