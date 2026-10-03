// Run-length strings in both directions, then the nested bracket format.
// Three plain functions, the way LeetCode's JavaScript asks for them: none of
// them keeps anything between calls.

const isDigit = (ch) => ch >= '0' && ch <= '9'

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} s
 * @return {string}
 */
var expand = function(s) {
  const out = []
  let i = 0
  while (i < s.length) {
    const letter = s[i]
    let j = i + 1
    while (j < s.length && isDigit(s[j])) j += 1
    // Every digit after the letter belongs to the count: a12 is twelve, and
    // Number('03') is 3, so leading zeros cost nothing.
    out.push(letter.repeat(Number(s.slice(i + 1, j))))
    i = j
  }
  return out.join('')
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string} s
 * @return {string}
 */
var compress = function(s) {
  const out = []
  let i = 0
  while (i < s.length) {
    let j = i
    while (j < s.length && s[j] === s[i]) j += 1
    out.push(s[i] + String(j - i))
    i = j
  }
  return out.join('')
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {string} s
 * @return {string}
 */
var decode = function(s) {
  // One frame per open bracket: the text built before it, and how many
  // times the bracketed part repeats.
  const stack = []
  let current = []
  let count = 0
  for (const ch of s) {
    if (isDigit(ch)) {
      count = count * 10 + Number(ch)
    } else if (ch === '[') {
      stack.push([current, count])
      current = []
      count = 0
    } else if (ch === ']') {
      const [before, times] = stack.pop()
      before.push(current.join('').repeat(times))
      current = before
    } else {
      current.push(ch)
    }
  }
  return current.join('')
}
