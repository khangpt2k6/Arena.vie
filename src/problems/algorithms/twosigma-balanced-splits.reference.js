// A part may be rearranged, so nesting never matters: only the counts do. A
// part works when its length is even and its wildcards can cover the gap
// between "(" and ")" plus the gap between "[" and "]". Leftover wildcards
// then come in pairs and turn into "()" pairs.

const ROUND = { '(': 1, ')': -1 }
const SQUARE = { '[': 1, ']': -1 }

/**
 * @param {string} s
 * @return {number}
 */
var countBalancedSplits = function(s) {
  if (s.length % 2) return 0 // one of the two parts would have odd length
  const all = tally(s, s.length)
  let roundGap = 0
  let squareGap = 0
  let wild = 0
  let splits = 0
  for (let i = 0; i < s.length - 1; i++) {
    const ch = s[i]
    roundGap += ROUND[ch] || 0
    squareGap += SQUARE[ch] || 0
    if (ch === '?') wild++
    if (i % 2 === 0) continue // the left part s[0..i] has odd length
    const left = covers(roundGap, squareGap, wild)
    const right = covers(all.roundGap - roundGap, all.squareGap - squareGap, all.wild - wild)
    if (left && right) splits++
  }
  return splits
}

// The gaps and the wildcard count of the first `length` characters.
function tally(s, length) {
  let roundGap = 0
  let squareGap = 0
  let wild = 0
  for (let i = 0; i < length; i++) {
    roundGap += ROUND[s[i]] || 0
    squareGap += SQUARE[s[i]] || 0
    if (s[i] === '?') wild++
  }
  return { roundGap, squareGap, wild }
}

// Each missing bracket costs one wildcard. The length is even, so whatever
// is left over is an even number of wildcards.
function covers(roundGap, squareGap, wild) {
  return Math.abs(roundGap) + Math.abs(squareGap) <= wild
}
