// Give every index the key nums[i] - i. The level 1 rule (values grow exactly
// as fast as the indices) means all picks share one key, so they fall into
// groups. The level 2 rule only asks the key never to drop along the picks:
// a weighted longest non-decreasing subsequence, with a Fenwick tree over the
// sorted keys for "best total so far with a key up to mine".
//
// Both levels share one shortcut. Removing a pick keeps the rest balanced, so
// when some value is positive the best answer uses positive values only, and
// when none is, it is the largest value alone.

function largestOf(nums) {
  let top = nums[0]
  for (const x of nums) top = Math.max(top, x)
  return top
}

function bestUpTo(tree, r) {
  // Largest total ending at a key ranked r or lower (0 if none yet).
  let found = 0
  for (; r > 0; r -= r & -r) found = Math.max(found, tree[r])
  return found
}

function raiseFrom(tree, r, total) {
  // Every Fenwick range that covers rank r now holds at least total.
  for (; r < tree.length; r += r & -r) tree[r] = Math.max(tree[r], total)
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[]} nums
 * @return {number}
 */
var maxSumOfBalancedSubsequence = function(nums) {
  const top = largestOf(nums)
  if (top <= 0) return top
  const total = new Map()
  let best = 0
  nums.forEach((x, i) => {
    if (x <= 0) return
    const sum = (total.get(x - i) ?? 0) + x
    total.set(x - i, sum)
    best = Math.max(best, sum)
  })
  return best
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[]} nums
 * @return {number}
 */
var maxBalancedSubsequenceSum = function(nums) {
  const top = largestOf(nums)
  if (top <= 0) return top
  const keys = [...new Set(nums.flatMap((x, i) => (x > 0 ? [x - i] : [])))].sort((a, b) => a - b)
  const rank = new Map(keys.map((key, r) => [key, r + 1]))
  const tree = new Array(keys.length + 1).fill(0)
  let best = 0
  nums.forEach((x, i) => {
    if (x <= 0) return
    const r = rank.get(x - i)
    const total = x + bestUpTo(tree, r)
    raiseFrom(tree, r, total)
    best = Math.max(best, total)
  })
  return best
}
