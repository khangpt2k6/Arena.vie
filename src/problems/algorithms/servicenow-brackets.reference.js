// Level 1 builds the strings one character at a time and never writes a
// prefix that cannot be finished. Level 2 never swaps anything: the lowest
// point of the running balance says how many swaps it takes.

/**
 * opens and closes count what is still to be placed. A ')' fits only while
 * more '(' than ')' are already down, which is closes > opens.
 */
function extend(prefix, opens, closes, found) {
  if (closes === 0) {
    found.push(prefix.join(''))
    return
  }
  if (opens > 0) {
    prefix.push('(')
    extend(prefix, opens - 1, closes, found)
    prefix.pop()
  }
  if (closes > opens) {
    prefix.push(')')
    extend(prefix, opens, closes - 1, found)
    prefix.pop()
  }
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number} n
 * @return {string[]}
 */
var generateParenthesis = function(n) {
  const found = []
  extend([], n, n, found)
  return found
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string} s
 * @return {number}
 */
var minSwaps = function(s) {
  // balance = '[' minus ']' so far. Its lowest point, as a positive number,
  // is how many ']' have no '[' before them to match. Swapping the first
  // unmatched ']' with the last '[' fixes two of them.
  let balance = 0
  let lowest = 0
  for (const ch of s) {
    balance += ch === '[' ? 1 : -1
    lowest = Math.min(lowest, balance)
  }
  return Math.floor((-lowest + 1) / 2)
}
