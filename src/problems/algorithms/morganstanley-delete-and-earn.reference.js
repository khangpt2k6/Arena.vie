// House Robber with two running totals, then Delete and Earn, which is the
// same DP run over the values instead of the positions.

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
