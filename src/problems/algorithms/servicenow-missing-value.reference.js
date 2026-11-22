// Level 1 binary searches on pair alignment: before the single value every
// pair starts at an even index, after it every pair starts at an odd one.
// Level 2 uses the array as its own lookup table: value v belongs at index
// v - 1, and the first index that does not hold its value is the answer.

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[]} nums
 * @return {number}
 */
var singleNonDuplicate = function(nums) {
  let low = 0
  let high = nums.length - 1
  while (low < high) {
    let mid = Math.floor((low + high) / 2)
    mid -= mid % 2 // the pair that should start here starts at an even index
    if (nums[mid] === nums[mid + 1]) {
      low = mid + 2 // still aligned, so the single value is further right
    } else {
      high = mid // alignment broke at mid or before it
    }
  }
  return nums[low]
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[]} nums
 * @return {number}
 */
var firstMissingPositive = function(nums) {
  // The answer is between 1 and n + 1, so only the values 1..n matter. Each
  // swap puts one value at its home for good, so there are at most n swaps.
  const n = nums.length
  for (let i = 0; i < n; i++) {
    while (nums[i] >= 1 && nums[i] <= n && nums[nums[i] - 1] !== nums[i]) {
      const home = nums[i] - 1
      const value = nums[i]
      nums[i] = nums[home]
      nums[home] = value
    }
  }
  for (let i = 0; i < n; i++) {
    if (nums[i] !== i + 1) return i + 1
  }
  return n + 1
}
