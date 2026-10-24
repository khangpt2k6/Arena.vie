// Three palindrome checks, each a step up from the last: skip what is not a
// letter or digit, then allow one deletion, then allow k. The first two are
// two pointers in O(n); the third is a table over substrings in O(n^2).

const isAlnum = (ch) => /[A-Za-z0-9]/.test(ch)

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} s
 * @return {boolean}
 */
var isPalindrome = function(s) {
  // Two pointers that step over anything that is not a letter or digit, so
  // no cleaned copy of the string is built.
  let i = 0
  let j = s.length - 1
  while (i < j) {
    if (!isAlnum(s[i])) {
      i += 1
    } else if (!isAlnum(s[j])) {
      j -= 1
    } else if (s[i].toLowerCase() !== s[j].toLowerCase()) {
      return false
    } else {
      i += 1
      j -= 1
    }
  }
  return true
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string} s
 * @return {boolean}
 */
var validPalindrome = function(s) {
  const isRangePalindrome = (i, j) => {
    while (i < j) {
      if (s[i] !== s[j]) return false
      i += 1
      j -= 1
    }
    return true
  }

  // Walk in from both ends. At the first mismatch one of the two characters
  // has to go: try both, each with one more linear check.
  let i = 0
  let j = s.length - 1
  while (i < j) {
    if (s[i] !== s[j]) return isRangePalindrome(i + 1, j) || isRangePalindrome(i, j - 1)
    i += 1
    j -= 1
  }
  return true
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {string} s
 * @param {number} k
 * @return {boolean}
 */
var isValidPalindrome = function(s, k) {
  // cost[j] is the fewest deletions that make s[i..j] a palindrome, for the
  // row i being filled. Rows run from the end of the string back to the
  // start, so one array holds the row below and the row being built.
  const n = s.length
  if (n <= 1) return true
  const cost = new Array(n).fill(0)
  for (let i = n - 2; i >= 0; i--) {
    let inner = 0 // cost of s[i+1..j-1], read before it is overwritten
    for (let j = i + 1; j < n; j++) {
      const below = cost[j] // cost of s[i+1..j]
      if (s[i] === s[j]) {
        cost[j] = inner
      } else {
        cost[j] = 1 + Math.min(below, cost[j - 1])
      }
      inner = below
    }
  }
  return cost[n - 1] <= k
}
