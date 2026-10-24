// Three intersections: the distinct values two arrays share, the same with
// repeats counted, then the values every one of k sorted lists holds. The first
// two are one hash pass each; the last walks k cursors forward together.

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[]} nums1
 * @param {number[]} nums2
 * @return {number[]}
 */
var intersection = function(nums1, nums2) {
  // Hash the smaller array so the set costs O(min(m, n)) space.
  if (nums1.length > nums2.length) [nums1, nums2] = [nums2, nums1]
  const small = new Set(nums1)
  const found = []
  for (const value of nums2) {
    if (small.has(value)) {
      found.push(value)
      small.delete(value) // report each value once
    }
  }
  return found
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[]} nums1
 * @param {number[]} nums2
 * @return {number[]}
 */
var intersect = function(nums1, nums2) {
  // Count the smaller array, then spend one count per match.
  if (nums1.length > nums2.length) [nums1, nums2] = [nums2, nums1]
  const left = new Map()
  for (const value of nums1) left.set(value, (left.get(value) ?? 0) + 1)
  const found = []
  for (const value of nums2) {
    const count = left.get(value) ?? 0
    if (count > 0) {
      found.push(value)
      left.set(value, count - 1)
    }
  }
  return found
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number[][]} lists
 * @return {number[]}
 */
var intersectSorted = function(lists) {
  // One cursor per list. The largest value under any cursor is the smallest
  // candidate left, so every other cursor skips up to it. When all of them
  // land on it, it is in every list.
  if (lists.length === 0 || lists.some((values) => values.length === 0)) return []
  const cursors = new Array(lists.length).fill(0)
  const found = []
  for (;;) {
    let target = -Infinity
    lists.forEach((values, i) => {
      target = Math.max(target, values[cursors[i]])
    })
    let agreed = true
    for (let i = 0; i < lists.length; i += 1) {
      const values = lists[i]
      let at = cursors[i]
      while (at < values.length && values[at] < target) at += 1
      if (at === values.length) return found
      cursors[i] = at
      if (values[at] !== target) agreed = false
    }
    if (agreed) {
      found.push(target)
      // Step every cursor past the value, duplicates included.
      for (let i = 0; i < lists.length; i += 1) {
        const values = lists[i]
        let at = cursors[i]
        while (at < values.length && values[at] === target) at += 1
        if (at === values.length) return found
        cursors[i] = at
      }
    }
  }
}
