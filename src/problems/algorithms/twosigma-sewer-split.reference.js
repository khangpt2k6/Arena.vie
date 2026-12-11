// Cutting the pipe above node v leaves two parts: everything that drains
// through v, and the rest. So one pass that totals the flow through every
// node is enough: the two parts are flow[v] and total - flow[v].

/**
 * @param {number[]} parent
 * @param {number[]} inflow
 * @return {number}
 */
var drainagePartition = function(parent, inflow) {
  const flow = flowThrough(parent, inflow)
  const total = flow[0]
  // One candidate cut per node other than the root.
  let best = Infinity
  for (let node = 1; node < parent.length; node++) {
    best = Math.min(best, Math.abs(total - 2 * flow[node]))
  }
  return best
}

// parent[i] < i, so walking the indices backwards finishes every node before
// its parent is read. No recursion, no child lists.
function flowThrough(parent, inflow) {
  const flow = [...inflow]
  for (let node = parent.length - 1; node > 0; node--) {
    flow[parent[node]] += flow[node]
  }
  return flow
}
