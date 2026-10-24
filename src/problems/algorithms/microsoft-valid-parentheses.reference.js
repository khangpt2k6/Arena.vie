// Brackets three ways: is the string valid, where does it first go wrong once
// other characters are mixed in, and the fewest deletions that make it valid.
// Each is one pass with a stack of the openers still waiting for a closer.

const CLOSER_TO_OPENER = { ')': '(', ']': '[', '}': '{' }

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} s
 * @return {boolean}
 */
var isValid = function(s) {
  const stack = []
  for (const ch of s) {
    if (ch in CLOSER_TO_OPENER) {
      if (stack.length === 0 || stack.pop() !== CLOSER_TO_OPENER[ch]) return false
    } else {
      stack.push(ch)
    }
  }
  return stack.length === 0
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string} s
 * @return {number}
 */
var firstErrorIndex = function(s) {
  // Indexes, not characters: the answer is a position. A closer that finds
  // nothing open, or the wrong kind on top, is the error. If the scan ends
  // clean, the oldest opener still open is the one to report.
  const stack = []
  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i]
    if (ch === '(' || ch === '[' || ch === '{') {
      stack.push(i)
    } else if (ch in CLOSER_TO_OPENER) {
      if (stack.length === 0 || s[stack[stack.length - 1]] !== CLOSER_TO_OPENER[ch]) return i
      stack.pop()
    }
  }
  return stack.length > 0 ? stack[0] : -1
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {string} s
 * @return {string}
 */
var minRemoveToMakeValid = function(s) {
  // Each ')' pairs with the closest unpaired '(' before it. Mark the ')' that
  // find none, then the '(' still unpaired at the end, and build the answer
  // once, skipping the marks.
  const drop = new Array(s.length).fill(false)
  const openIndexes = []
  for (let i = 0; i < s.length; i += 1) {
    if (s[i] === '(') {
      openIndexes.push(i)
    } else if (s[i] === ')') {
      if (openIndexes.length > 0) openIndexes.pop()
      else drop[i] = true
    }
  }
  for (const i of openIndexes) drop[i] = true
  const kept = []
  for (let i = 0; i < s.length; i += 1) {
    if (!drop[i]) kept.push(s[i])
  }
  return kept.join('')
}
