// Words are nodes and one changed letter is an edge, so the fewest changes is
// a breadth first search. Neighbours come from trying every letter at every
// position against a set, not from comparing every pair of words.

const LETTERS = 'abcdefghijklmnopqrstuvwxyz'

const neighbours = (word, allowed) => {
  const found = []
  for (let i = 0; i < word.length; i += 1) {
    for (const letter of LETTERS) {
      if (letter === word[i]) continue
      const candidate = word.slice(0, i) + letter + word.slice(i + 1)
      if (allowed.has(candidate)) found.push(candidate)
    }
  }
  return found
}

const smallest = (list) => list.reduce((best, word) => (word < best ? word : best))

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} source
 * @param {string} target
 * @param {string[]} words
 * @return {number}
 */
var minSteps = function(source, target, words) {
  if (source === target) return 0
  const allowed = new Set(words)
  if (!allowed.has(target)) return -1
  const seen = new Set([source])
  let frontier = [source]
  let steps = 0
  while (frontier.length > 0) {
    steps += 1
    const following = []
    for (const word of frontier) {
      for (const next of neighbours(word, allowed)) {
        if (next === target) return steps
        if (!seen.has(next)) {
          seen.add(next)
          following.push(next)
        }
      }
    }
    frontier = following
  }
  return -1
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string} source
 * @param {string} target
 * @param {string[]} words
 * @return {string[]}
 */
var shortestPath = function(source, target, words) {
  if (source === target) return [source]
  const allowed = new Set(words)
  if (!allowed.has(target)) return []
  // Distance from every word to the target, by a search from the target.
  const dist = new Map([[target, 0]])
  let frontier = [target]
  while (frontier.length > 0) {
    const following = []
    for (const word of frontier) {
      for (const next of neighbours(word, allowed)) {
        if (!dist.has(next)) {
          dist.set(next, dist.get(word) + 1)
          following.push(next)
        }
      }
    }
    frontier = following
  }
  // Walk forward, always to the smallest word that is one step closer.
  const options = neighbours(source, allowed).filter((word) => dist.has(word))
  if (options.length === 0) return []
  let left = Math.min(...options.map((word) => dist.get(word)))
  const path = [source, smallest(options.filter((word) => dist.get(word) === left))]
  while (path[path.length - 1] !== target) {
    left -= 1
    path.push(smallest(neighbours(path[path.length - 1], allowed).filter((word) => dist.get(word) === left)))
  }
  return path
}
