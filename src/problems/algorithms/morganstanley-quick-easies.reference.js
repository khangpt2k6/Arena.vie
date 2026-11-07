// Three short questions in the time of one: count then scan, detect a cycle,
// and sort so the closest pairs sit next to each other.

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} s
 * @return {number}
 */
var firstUniqChar = function(s) {
  const counts = new Map()
  for (const ch of s) counts.set(ch, (counts.get(ch) ?? 0) + 1)
  for (let i = 0; i < s.length; i++) if (counts.get(s[i]) === 1) return i
  return -1
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number} n
 * @return {boolean}
 */
var isHappy = function(n) {
  // The sequence either reaches 1 or repeats a number. Floyd's two
  // pointers notice the repeat without storing anything.
  const step = (x) => {
    let total = 0
    while (x > 0) {
      const d = x % 10
      total += d * d
      x = Math.floor(x / 10)
    }
    return total
  }
  let slow = n
  let fast = step(n)
  while (fast !== 1 && slow !== fast) {
    slow = step(slow)
    fast = step(step(fast))
  }
  return fast === 1
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number[]} arr
 * @return {number[][]}
 */
var minimumAbsDifference = function(arr) {
  // After sorting, the closest pair is always two neighbours.
  const a = [...arr].sort((x, y) => x - y)
  let gap = Infinity
  for (let i = 1; i < a.length; i++) gap = Math.min(gap, a[i] - a[i - 1])
  const pairs = []
  for (let i = 1; i < a.length; i++) if (a[i] - a[i - 1] === gap) pairs.push([a[i - 1], a[i]])
  return pairs
}
