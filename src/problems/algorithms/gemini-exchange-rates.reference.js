// Currency conversion over known pairs, LeetCode 399 in an exchange's terms.
// A weighted union-find: every currency points toward a root, and stores how
// many units of its parent one unit of it buys. A query is then two walks to
// the root and one division, however many pairs sit between the currencies.

/**
 * @param {string[][]} pairs
 * @param {number[]} rates
 * @param {string[][]} queries
 * @return {number[]}
 */
var convert = function(pairs, rates, queries) {
  const parent = new Map()
  const weight = new Map() // weight(c) = units of parent(c) that one c buys

  const find = (c) => {
    // Walk up iteratively, then point every currency on the path straight at
    // the root, multiplying the weights on the way.
    const path = []
    while (parent.get(c) !== c) {
      path.push(c)
      c = parent.get(c)
    }
    const root = c
    for (let i = path.length - 1; i >= 0; i -= 1) {
      const node = path[i]
      const up = parent.get(node)
      if (up !== root) weight.set(node, weight.get(node) * weight.get(up))
      parent.set(node, root)
    }
    return root
  }

  pairs.forEach(([base, quote], i) => {
    for (const c of [base, quote]) {
      if (!parent.has(c)) {
        parent.set(c, c)
        weight.set(c, 1)
      }
    }
    const rootBase = find(base)
    const rootQuote = find(quote)
    if (rootBase === rootQuote) return
    // 1 base = rate quote, restated between the two roots.
    parent.set(rootBase, rootQuote)
    weight.set(rootBase, (rates[i] * weight.get(quote)) / weight.get(base))
  })

  return queries.map(([source, target]) => {
    if (!parent.has(source) || !parent.has(target)) return -1
    if (find(source) !== find(target)) return -1
    return weight.get(source) / weight.get(target)
  })
}
