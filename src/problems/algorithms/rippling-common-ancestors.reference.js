// Three questions over one list of (parent, child) pairs. Each one only ever
// walks upwards, so the useful index is child -> parents. The walks use an
// explicit stack or queue: a family line thousands of generations deep should
// not depend on how deep the call stack can go.

function parentsOf(pairs) {
  const parents = new Map()
  for (const [parent, child] of pairs) {
    if (!parents.has(child)) parents.set(child, [])
    parents.get(child).push(parent)
  }
  return parents
}

/** Everyone above person, each visited once however many paths lead there. */
function ancestors(parents, person) {
  const seen = new Set()
  const stack = [...(parents.get(person) || [])]
  while (stack.length > 0) {
    const above = stack.pop()
    if (!seen.has(above)) {
      seen.add(above)
      stack.push(...(parents.get(above) || []))
    }
  }
  return seen
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[][]} pairs
 * @return {number[][]}
 */
var findZeroAndOneParent = function(pairs) {
  const count = new Map()
  for (const [parent, child] of pairs) {
    if (!count.has(parent)) count.set(parent, 0)
    count.set(child, (count.get(child) || 0) + 1)
  }
  const byId = (a, b) => a - b
  const zero = [...count.keys()].filter((p) => count.get(p) === 0).sort(byId)
  const one = [...count.keys()].filter((p) => count.get(p) === 1).sort(byId)
  return [zero, one]
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[][]} pairs
 * @param {number} a
 * @param {number} b
 * @return {boolean}
 */
var hasCommonAncestor = function(pairs, a, b) {
  const parents = parentsOf(pairs)
  const mine = ancestors(parents, a)
  for (const person of ancestors(parents, b)) {
    if (mine.has(person)) return true
  }
  return false
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number[][]} pairs
 * @param {number} x
 * @return {number}
 */
var earliestAncestor = function(pairs, x) {
  const parents = parentsOf(pairs)
  const above = ancestors(parents, x)
  if (above.size === 0) return -1
  // Generations along the longest chain up from x. Visit a person only after
  // every child of theirs on the way up from x (Kahn's algorithm), so their
  // count is final when they pass it on.
  const waiting = new Map()
  for (const person of [x, ...above]) {
    for (const parent of parents.get(person) || []) {
      waiting.set(parent, (waiting.get(parent) || 0) + 1)
    }
  }
  const generation = new Map([[x, 0]])
  const queue = [x]
  for (let at = 0; at < queue.length; at += 1) {
    const person = queue[at]
    for (const parent of parents.get(person) || []) {
      generation.set(parent, Math.max(generation.get(parent) || 0, generation.get(person) + 1))
      waiting.set(parent, waiting.get(parent) - 1)
      if (waiting.get(parent) === 0) queue.push(parent)
    }
  }
  let best = -1
  let bestGeneration = -1
  for (const person of above) {
    const g = generation.get(person)
    if (g > bestGeneration || (g === bestGeneration && person < best)) {
      best = person
      bestGeneration = g
    }
  }
  return best
}
