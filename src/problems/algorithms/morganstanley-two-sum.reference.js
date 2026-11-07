// Two Sum with one hash map pass, then 3Sum by sorting and walking two
// pointers inward for every first number.

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[]} nums
 * @param {number} target
 * @return {number[]}
 */
var twoSum = function(nums, target) {
  // For each number, the partner it needs may already have been seen.
  const seen = new Map()
  for (let i = 0; i < nums.length; i++) {
    const j = seen.get(target - nums[i])
    if (j !== undefined) return [j, i]
    seen.set(nums[i], i)
  }
  return []
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[]} nums
 * @return {number[][]}
 */
var threeSum = function(nums) {
  const a = [...nums].sort((x, y) => x - y)
  const found = []
  for (let i = 0; i < a.length - 2; i++) {
    if (a[i] > 0) break // the three smallest left are all positive
    if (i > 0 && a[i] === a[i - 1]) continue // same first number, same triplets
    found.push(...pairsAfter(a, i))
  }
  return found
}

// Every distinct pair right of i that cancels a[i], by two pointers.
function pairsAfter(a, i) {
  const pairs = []
  let lo = i + 1
  let hi = a.length - 1
  while (lo < hi) {
    const total = a[i] + a[lo] + a[hi]
    if (total < 0) {
      lo++
      continue
    }
    if (total > 0) {
      hi--
      continue
    }
    pairs.push([a[i], a[lo], a[hi]])
    lo++
    hi--
    // Skip copies so the same pair is not reported twice.
    while (lo < hi && a[lo] === a[lo - 1]) lo++
  }
  return pairs
}
