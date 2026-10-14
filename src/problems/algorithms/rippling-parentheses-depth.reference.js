// Brackets three ways: the depth of a string known to be valid, the depth of
// one that may not be, then the longest valid run of parentheses. Each is one
// pass from left to right.

const CLOSER_TO_OPENER = { ')': '(', ']': '[', '}': '{' }

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} s
 * @return {number}
 */
var maxDepth = function(s) {
  // The string is valid, so a counter is enough: no need to check it.
  let depth = 0
  let best = 0
  for (const ch of s) {
    if (ch === '(') {
      depth += 1
      best = Math.max(best, depth)
    } else if (ch === ')') {
      depth -= 1
    }
  }
  return best
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string} s
 * @return {number}
 */
var maxDepthChecked = function(s) {
  // A stack of the openers still waiting for their closer. Its height is the
  // depth, and its top is the only opener a closer may match.
  const stack = []
  let best = 0
  for (const ch of s) {
    if (ch === '(' || ch === '[' || ch === '{') {
      stack.push(ch)
      best = Math.max(best, stack.length)
    } else if (ch in CLOSER_TO_OPENER) {
      if (stack.length === 0 || stack.pop() !== CLOSER_TO_OPENER[ch]) return -1
    }
  }
  return stack.length > 0 ? -1 : best
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {string} s
 * @return {number}
 */
var longestValidParentheses = function(s) {
  // The bottom of the stack is the index just before the current valid run;
  // above it sit the indexes of '(' not matched yet. After a match, the run
  // ending here starts right after the new top.
  const stack = [-1]
  let best = 0
  for (let i = 0; i < s.length; i += 1) {
    if (s[i] === '(') {
      stack.push(i)
      continue
    }
    stack.pop()
    if (stack.length > 0) {
      best = Math.max(best, i - stack[stack.length - 1])
    } else {
      stack.push(i) // an unmatched ')' cuts every run through it
    }
  }
  return best
}
