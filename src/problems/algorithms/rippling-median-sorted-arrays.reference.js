// Level 1 is LeetCode 4. Binary search a cut in the shorter array; the cut in
// the longer one follows, so the left halves together hold half of all the
// numbers. The cut is right when every number on the left is at most every
// number on the right.
//
// Level 2 has k arrays, where one cut no longer fixes the others. Binary
// search the value instead: the k-th smallest is the least x that at least k
// numbers are at most, and a binary search counts those in each array.

const LOW = -1000000
const HIGH = 1000000

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[]} nums1
 * @param {number[]} nums2
 * @return {number}
 */
var findMedianSortedArrays = function(nums1, nums2) {
  if (nums1.length > nums2.length) [nums1, nums2] = [nums2, nums1]
  const m = nums1.length
  const n = nums2.length
  const half = Math.floor((m + n + 1) / 2) // the left side gets the extra one when odd
  let lo = 0
  let hi = m
  while (lo <= hi) {
    const i = Math.floor((lo + hi) / 2) // how many of nums1 go left
    const j = half - i // how many of nums2 go left
    // An empty side is an infinity, so it never decides a comparison.
    const left1 = i > 0 ? nums1[i - 1] : -Infinity
    const right1 = i < m ? nums1[i] : Infinity
    const left2 = j > 0 ? nums2[j - 1] : -Infinity
    const right2 = j < n ? nums2[j] : Infinity
    if (left1 > right2) {
      hi = i - 1 // took too many from nums1
    } else if (left2 > right1) {
      lo = i + 1 // took too few from nums1
    } else {
      if ((m + n) % 2 === 1) return Math.max(left1, left2)
      return (Math.max(left1, left2) + Math.min(right1, right2)) / 2
    }
  }
  throw new Error('inputs are not sorted')
}

// ---- level 2 ----------------------------------------------------------
// How many numbers in a sorted array are at most x.
function countAtMost(nums, x) {
  let lo = 0
  let hi = nums.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (nums[mid] <= x) lo = mid + 1
    else hi = mid
  }
  return lo
}

/**
 * @param {number[][]} lists
 * @return {number}
 */
var findMedianSortedLists = function(lists) {
  const total = lists.reduce((sum, nums) => sum + nums.length, 0)
  // The least value with at least k numbers at or below it.
  const kth = (k) => {
    let lo = LOW
    let hi = HIGH
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2)
      const count = lists.reduce((sum, nums) => sum + countAtMost(nums, mid), 0)
      if (count >= k) hi = mid
      else lo = mid + 1
    }
    return lo
  }
  if (total % 2 === 1) return kth((total + 1) / 2)
  return (kth(total / 2) + kth(total / 2 + 1)) / 2
}
