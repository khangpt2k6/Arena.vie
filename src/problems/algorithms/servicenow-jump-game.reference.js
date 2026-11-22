// Both levels sweep left to right and keep the farthest index reached so far.
// Level 1 fails as soon as the sweep steps past it. Level 2 is a breadth first
// search in disguise: the indices one more jump can land on form a window,
// and the next window ends at the farthest index any of them reaches.

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[]} nums
 * @return {boolean}
 */
var canJump = function(nums) {
  let farthest = 0
  for (let i = 0; i < nums.length; i++) {
    if (i > farthest) return false
    farthest = Math.max(farthest, i + nums[i])
  }
  return true
};

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[]} nums
 * @return {number}
 */
var jump = function(nums) {
  let jumps = 0
  let windowEnd = 0 // the last index the jumps so far can land on
  let farthest = 0 // the farthest index one more jump can land on
  for (let i = 0; i < nums.length - 1; i++) {
    farthest = Math.max(farthest, i + nums[i])
    if (i === windowEnd) {
      jumps += 1
      windowEnd = farthest
    }
  }
  return jumps
};
