// Reverse the order of words three ways: on a string with split and join,
// on a character array in place, and on a character array that first needs
// its extra spaces squeezed out. The in-place trick: reverse everything, then
// reverse each word back.

const flip = (chars, lo, hi) => {
  while (lo < hi) {
    const t = chars[lo]
    chars[lo] = chars[hi]
    chars[hi] = t
    lo += 1
    hi -= 1
  }
}

const flipWords = (chars, length) => {
  // Reverse the first `length` characters, then each word inside them.
  flip(chars, 0, length - 1)
  let start = 0
  for (let i = 0; i <= length; i++) {
    if (i === length || chars[i] === ' ') {
      flip(chars, start, i - 1)
      start = i + 1
    }
  }
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} s
 * @return {string}
 */
var reverseWords = function(s) {
  // Splitting on runs of spaces after a trim drops the empty words.
  return s.trim().split(/ +/).reverse().join(' ')
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {character[]} chars
 * @return {void} Do not return anything, modify chars in-place instead.
 */
var reverseWordsInPlace = function(chars) {
  flipWords(chars, chars.length)
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {character[]} chars
 * @return {number}
 */
var cleanAndReverse = function(chars) {
  // Copy each word to the front with one space before it. The write index
  // never passes the read index, so nothing unread is lost.
  const n = chars.length
  let write = 0
  let i = 0
  while (i < n) {
    if (chars[i] === ' ') {
      i += 1
      continue
    }
    if (write > 0) {
      chars[write] = ' '
      write += 1
    }
    while (i < n && chars[i] !== ' ') {
      chars[write] = chars[i]
      write += 1
      i += 1
    }
  }
  flipWords(chars, write)
  return write
}
