// Two breadth first walks. The server farthest from any start is one end of a
// longest path, and the server farthest from that end is the other, so the
// second walk's largest distance is the answer. Iterative throughout, so a
// long chain of servers costs no stack.

// The server farthest from start, and how many cables away it is.
const farthest = (start, neighbors) => {
  const distance = new Array(neighbors.length).fill(-1)
  distance[start] = 0
  const order = [start]
  for (let i = 0; i < order.length; i += 1) { // order grows while we walk it
    const server = order[i]
    for (const next of neighbors[server]) {
      if (distance[next] < 0) {
        distance[next] = distance[server] + 1
        order.push(next)
      }
    }
  }
  // A breadth first walk reaches servers in order of distance, so the last
  // one reached is a farthest one.
  const last = order[order.length - 1]
  return [last, distance[last]]
}

/**
 * @param {number} gNodes
 * @param {number[]} gFrom
 * @param {number[]} gTo
 * @return {number}
 */
var longestPath = function(gNodes, gFrom, gTo) {
  const neighbors = Array.from({ length: gNodes + 1 }, () => [])
  for (let i = 0; i < gFrom.length; i += 1) {
    neighbors[gFrom[i]].push(gTo[i])
    neighbors[gTo[i]].push(gFrom[i])
  }
  const [end] = farthest(1, neighbors)
  return farthest(end, neighbors)[1]
}
