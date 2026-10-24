// Cut every leaf (later, every marked node) off the root at the lowest total
// edge weight. Bottom up: a subtree either pays for the edge above it or pays
// what it costs to cut everything inside it, whichever is cheaper.

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number} n
 * @param {number[][]} edges
 * @return {number}
 */
var minCut = function(n, edges) {
  const children = Array.from({ length: n }, () => [])
  for (const [parent, child, weight] of edges) children[parent].push([child, weight])

  // Cost to cut every leaf below node off node. A leaf has nothing below it,
  // so the only way to cut it off is the edge above it.
  const inside = (node) => {
    if (children[node].length === 0) return Infinity
    let total = 0
    for (const [child, weight] of children[node]) total += Math.min(weight, inside(child))
    return total
  }
  return inside(0)
}

// Orient the tree from the root with an explicit stack, then total each
// subtree after all of its children. `must` is null for "cut every leaf".
const cutOff = (n, edges, root, must) => {
  const adjacent = Array.from({ length: n }, () => [])
  for (const [u, v, weight] of edges) {
    adjacent[u].push([v, weight])
    adjacent[v].push([u, weight])
  }
  const parent = new Array(n).fill(-1)
  const up = new Array(n).fill(0)
  const seen = new Array(n).fill(false)
  seen[root] = true
  const order = []
  const stack = [root]
  while (stack.length > 0) {
    const node = stack.pop()
    order.push(node)
    for (const [next, weight] of adjacent[node]) {
      if (!seen[next]) {
        seen[next] = true
        parent[next] = node
        up[next] = weight
        stack.push(next)
      }
    }
  }
  const childCount = new Array(n).fill(0)
  for (let i = 1; i < order.length; i += 1) childCount[parent[order[i]]] += 1

  const inside = new Array(n).fill(0)
  for (let i = order.length - 1; i >= 1; i -= 1) {
    const node = order[i]
    const cut = must ? must[node] : childCount[node] === 0
    const below = cut ? Infinity : inside[node]
    inside[parent[node]] += Math.min(up[node], below)
  }
  return inside[root]
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number} n
 * @param {number[][]} edges
 * @param {number} root
 * @return {number}
 */
var minCutTree = function(n, edges, root) {
  return cutOff(n, edges, root, null)
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number} n
 * @param {number[][]} edges
 * @param {number} root
 * @param {number[]} marked
 * @return {number}
 */
var minCutMarked = function(n, edges, root, marked) {
  const must = new Array(n).fill(false)
  for (const node of marked) must[node] = true
  return cutOff(n, edges, root, must)
}
