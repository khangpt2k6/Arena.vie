// Shortest distance between two words in a list. Level 1 is one pass with the
// last position of each word. Level 2 answers many pairs, so it keeps every
// word's positions and merges two sorted lists per query. Level 3 lets both
// words be the same word.

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string[]} wordsDict
 * @param {string} word1
 * @param {string} word2
 * @return {number}
 */
var shortestDistance = function(wordsDict, word1, word2) {
  // The closest pair always involves the latest sighting of the other word,
  // so remembering the last index of each is enough.
  let last1 = -1
  let last2 = -1
  let best = wordsDict.length
  for (let index = 0; index < wordsDict.length; index += 1) {
    const word = wordsDict[index]
    if (word === word1) last1 = index
    else if (word === word2) last2 = index
    else continue
    if (last1 >= 0 && last2 >= 0) best = Math.min(best, Math.abs(last1 - last2))
  }
  return best
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string[]} wordsDict
 */
var WordDistance = function(wordsDict) {
  // Positions come out sorted because the list is read left to right.
  this.positions = new Map()
  wordsDict.forEach((word, index) => {
    if (!this.positions.has(word)) this.positions.set(word, [])
    this.positions.get(word).push(index)
  })
}

/**
 * @param {string} word1
 * @param {string} word2
 * @return {number}
 */
WordDistance.prototype.shortest = function(word1, word2) {
  if (word1 === word2) {
    // ---- level 3: the gap between two different occurrences ----
    const spots = this.positions.get(word1)
    if (spots.length < 2) return -1
    let gap = Infinity
    for (let k = 1; k < spots.length; k += 1) gap = Math.min(gap, spots[k] - spots[k - 1])
    return gap
  }
  const first = this.positions.get(word1)
  const second = this.positions.get(word2)
  // Merge walk: always advance the pointer at the smaller position, the only
  // one that can still get closer to the other list.
  let i = 0
  let j = 0
  let best = Infinity
  while (i < first.length && j < second.length) {
    const a = first[i]
    const b = second[j]
    if (a < b) {
      best = Math.min(best, b - a)
      i += 1
    } else {
      best = Math.min(best, a - b)
      j += 1
    }
  }
  return best
}
