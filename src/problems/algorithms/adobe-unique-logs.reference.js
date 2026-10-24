// The cost only depends on when each code first shows up. Once a code is in,
// every later step pays for it, so the best order lets the codes in as late as
// possible: all copies of the most frequent code first, then the next most
// frequent, and so on. Code number j (counting from 1) is then paid for during
// its own block and every block after it, which adds up to sum of j * count_j
// over the codes sorted by count, largest first.

const countCodes = (logs) => {
  const counts = new Map()
  for (const code of logs) counts.set(code, (counts.get(code) || 0) + 1)
  return counts
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[]} logs
 * @return {number}
 */
var minimumCost = function(logs) {
  const counts = [...countCodes(logs).values()].sort((a, b) => b - a)
  let total = 0
  counts.forEach((count, index) => {
    // The (index + 1)-th code to appear is counted once per log in its block.
    total += (index + 1) * count
  })
  return total
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[]} logs
 * @return {number[]}
 */
var arrangeLogs = function(logs) {
  // Blocks by count, largest first. Codes with the same count can go in
  // either order at the same cost, so the smaller code goes first: that makes
  // the order the lexicographically smallest of the cheapest ones.
  const counts = countCodes(logs)
  const order = [...counts.keys()].sort((a, b) => counts.get(b) - counts.get(a) || a - b)
  const result = []
  for (const code of order) {
    for (let i = 0; i < counts.get(code); i += 1) result.push(code)
  }
  return result
}
