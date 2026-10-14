// Words in a document: how many, the most common one, then the k most common.
// Every level splits the document the same way, so the split lives in one
// helper and each function only decides what to do with the words.

const WHITESPACE = ' \t\n\r'

/** Every word in order: the runs left between separators. */
function splitWords(document, delimiters) {
  const separators = new Set(WHITESPACE + delimiters)
  const words = []
  let start = -1 // where the current word began, -1 between words
  // One step past the end acts as a final separator, so the last word closes.
  for (let i = 0; i <= document.length; i += 1) {
    if (i === document.length || separators.has(document[i])) {
      if (start !== -1) words.push(document.slice(start, i))
      start = -1
    } else if (start === -1) {
      start = i
    }
  }
  return words
}

/** Split first, then lowercase, so a delimiter only matches its own case. */
function lowerCounts(document, delimiters) {
  const counts = new Map()
  for (const word of splitWords(document, delimiters)) {
    const key = word.toLowerCase()
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return counts
}

/** Highest count first, then the alphabet. */
function beats(counts, a, b) {
  const diff = counts.get(a) - counts.get(b)
  return diff > 0 || (diff === 0 && a < b)
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} document
 * @param {string} delimiters
 * @return {number}
 */
var countWords = function(document, delimiters) {
  return splitWords(document, delimiters).length
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string} document
 * @param {string} delimiters
 * @return {string}
 */
var mostFrequentWord = function(document, delimiters) {
  const counts = lowerCounts(document, delimiters)
  let best = ''
  for (const word of counts.keys()) {
    if (best === '' || beats(counts, word, best)) best = word
  }
  return best
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {string} document
 * @param {string} delimiters
 * @param {number} k
 * @return {string[]}
 */
var topKFrequentWords = function(document, delimiters, k) {
  const counts = lowerCounts(document, delimiters)
  const ranked = [...counts.keys()].sort((a, b) => (beats(counts, a, b) ? -1 : 1))
  return ranked.slice(0, k)
}
