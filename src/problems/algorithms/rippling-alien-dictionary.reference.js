// Kahn's algorithm over at most 26 letters. Only adjacent words say anything:
// the first letter where they differ is ordered, and nothing after it is. A
// word followed by its own proper prefix can never be sorted, so that list has
// no valid order. For a unique answer the judge can compare, the ready letter
// that comes first in English is always placed next. With 26 letters a scan
// for it costs no more than a heap. Any valid order would do in the real round.

const LETTERS = 'abcdefghijklmnopqrstuvwxyz'

// Letter -> letters that must come after it, or null if no order exists.
const lettersAfter = (words) => {
  const after = new Map()
  for (const word of words) {
    for (const letter of word) {
      if (!after.has(letter)) after.set(letter, new Set())
    }
  }
  for (let w = 1; w < words.length; w += 1) {
    const first = words[w - 1]
    const second = words[w]
    const shorter = Math.min(first.length, second.length)
    let i = 0
    while (i < shorter && first[i] === second[i]) i += 1
    if (i < shorter) {
      // The first difference is the only thing this pair says.
      after.get(first[i]).add(second[i])
    } else if (first.length > second.length) {
      // One word is a prefix of the other, so the shorter must come first.
      return null
    }
  }
  return after
}

/**
 * @param {string[]} words
 * @return {string}
 */
var alienOrder = function(words) {
  const after = lettersAfter(words)
  if (after === null) return ''
  const waiting = new Map()
  for (const letter of after.keys()) waiting.set(letter, 0)
  for (const later of after.values()) {
    for (const letter of later) waiting.set(letter, waiting.get(letter) + 1)
  }
  const ready = new Set([...waiting.keys()].filter((letter) => waiting.get(letter) === 0))
  let order = ''
  while (ready.size > 0) {
    const letter = [...LETTERS].find((candidate) => ready.has(candidate))
    ready.delete(letter)
    order += letter
    for (const later of after.get(letter)) {
      waiting.set(later, waiting.get(later) - 1)
      if (waiting.get(later) === 0) ready.add(later)
    }
  }
  // A letter on a cycle never runs out of letters it waits for, so it is
  // never placed and the order comes up short.
  return order.length === after.size ? order : ''
}
