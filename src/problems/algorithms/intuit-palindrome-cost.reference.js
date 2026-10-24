// The cost of one substring is floor(odd / 2), where odd is how many letters
// appear an odd number of times in it. odd always has the same parity as the
// substring's length, so floor(odd / 2) = (odd - (length % 2)) / 2 and the sum
// splits in two:
//   the sum of odd over every substring, which is, letter by letter, the
//   number of substrings holding that letter an odd number of times,
//   minus the number of substrings of odd length.
// A substring s[i:j] holds letter c an odd number of times exactly when the
// prefix parities of c at i and at j differ. Counting the prefixes where the
// parity is 1 gives the pairs that differ as ones * (n + 1 - ones). O(n) in
// total. The answer stays below 2^53 for n up to 10^5, so plain numbers are
// exact.

/**
 * @param {string} s
 * @return {number}
 */
var palindromeCostSum = function(s) {
  const n = s.length
  const positions = new Map()
  for (let i = 0; i < n; i += 1) {
    const letter = s[i]
    if (!positions.has(letter)) positions.set(letter, [])
    positions.get(letter).push(i)
  }

  let oddTotal = 0
  for (const spots of positions.values()) {
    // The prefix of length p holds an odd count of this letter for p in
    // (spots[0], spots[1]], (spots[2], spots[3]], ... and, when the count is
    // odd, (spots[last], n].
    let ones = 0
    for (let k = 0; k + 1 < spots.length; k += 2) {
      ones += spots[k + 1] - spots[k]
    }
    if (spots.length % 2 === 1) ones += n - spots[spots.length - 1]
    oddTotal += ones * (n + 1 - ones)
  }

  // Prefix lengths 0..n: a substring has odd length when its two ends differ
  // in parity.
  const evenEnds = Math.floor(n / 2) + 1
  const oddEnds = Math.floor((n + 1) / 2)
  const oddLength = evenEnds * oddEnds

  return (oddTotal - oddLength) / 2
}
