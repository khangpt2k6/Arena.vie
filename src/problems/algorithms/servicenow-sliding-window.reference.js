// Both levels slide a window along the input, and each end of the window
// only moves forward. Level 1 keeps the longest window that k changes can
// turn into one letter. Level 2 counts the windows with at most k distinct
// values twice, and subtracts.

/**
 * How many subarrays hold at most k distinct values. For each right end,
 * the ones ending there start anywhere from left to right.
 */
function atMostDistinct(nums, k) {
  const counts = new Map()
  let left = 0
  let total = 0
  for (let right = 0; right < nums.length; right++) {
    counts.set(nums[right], (counts.get(nums[right]) ?? 0) + 1)
    while (counts.size > k) {
      const gone = nums[left]
      counts.set(gone, counts.get(gone) - 1)
      if (counts.get(gone) === 0) counts.delete(gone)
      left += 1
    }
    total += right - left + 1
  }
  return total
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} s
 * @param {number} k
 * @return {number}
 */
var characterReplacement = function(s, k) {
  const counts = new Map()
  let best = 0 // the most copies of one letter any window has held so far
  let left = 0
  for (let right = 0; right < s.length; right++) {
    const letter = s[right]
    counts.set(letter, (counts.get(letter) ?? 0) + 1)
    best = Math.max(best, counts.get(letter))
    // Letters to change = window length - best. When that is over k, slide
    // the window instead of shrinking it.
    if (right - left + 1 - best > k) {
      counts.set(s[left], counts.get(s[left]) - 1)
      left += 1
    }
  }
  return s.length - left
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[]} nums
 * @param {number} k
 * @return {number}
 */
var subarraysWithKDistinct = function(nums, k) {
  // Exactly k = (at most k) - (at most k - 1).
  return atMostDistinct(nums, k) - atMostDistinct(nums, k - 1)
}
