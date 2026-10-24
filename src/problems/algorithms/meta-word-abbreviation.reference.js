// Two string scans that are all edge cases: walk an abbreviation against a
// word, then read an integer out of a messy string. Both read one character
// at a time and build numbers digit by digit, never by slicing and converting.

const INT_MAX = 2 ** 31 - 1
const INT_MIN = -(2 ** 31)
const isDigit = (ch) => ch >= '0' && ch <= '9'

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} word
 * @param {string} abbr
 * @return {boolean}
 */
var validWordAbbreviation = function(word, abbr) {
  let i = 0 // walks the word
  let j = 0 // walks the abbreviation
  while (i < word.length && j < abbr.length) {
    if (isDigit(abbr[j])) {
      if (abbr[j] === '0') return false // a leading zero, or a skip of zero letters
      let skip = 0
      while (j < abbr.length && isDigit(abbr[j])) {
        skip = skip * 10 + (abbr.charCodeAt(j) - 48)
        j += 1
      }
      i += skip
    } else {
      if (word[i] !== abbr[j]) return false
      i += 1
      j += 1
    }
  }
  // Both must run out together: a skip past the end leaves i too big.
  return i === word.length && j === abbr.length
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string} s
 * @return {number}
 */
var myAtoi = function(s) {
  let i = 0
  const n = s.length
  while (i < n && s[i] === ' ') i += 1
  let sign = 1
  if (i < n && (s[i] === '+' || s[i] === '-')) {
    sign = s[i] === '-' ? -1 : 1
    i += 1
  }
  let value = 0
  while (i < n && isDigit(s[i])) {
    value = value * 10 + (s.charCodeAt(i) - 48)
    // Clamp as soon as it is out of range, so the number never grows past 11
    // digits however long the input is (and stays exact as a double).
    if (sign * value > INT_MAX) return INT_MAX
    if (sign * value < INT_MIN) return INT_MIN
    i += 1
  }
  return sign * value + 0 // + 0 turns -0 into 0
}
