// Level 1 is a disjoint set (union-find): every server points toward a root,
// and two servers share a component when they reach the same root. Union by
// size and path compression keep those paths short. Level 2 needs links to
// come out again, which union-find cannot do, so it finds the critical links
// (bridges) with one depth-first search instead.

// ---- level 1 ----------------------------------------------------------
class NetworkLinks {
  #parent
  #size
  #count

  /**
   * @param {number} n
   */
  constructor(n) {
    this.#parent = Array.from({ length: n }, (_, server) => server)
    this.#size = new Array(n).fill(1)
    this.#count = n
  }

  /**
   * @param {number} a
   * @param {number} b
   * @return {boolean}
   */
  connect(a, b) {
    let rootA = this.#find(a)
    let rootB = this.#find(b)
    if (rootA === rootB) return false
    if (this.#size[rootA] < this.#size[rootB]) [rootA, rootB] = [rootB, rootA]
    // The smaller tree goes under the larger one, so no path grows long.
    this.#parent[rootB] = rootA
    this.#size[rootA] += this.#size[rootB]
    this.#count -= 1
    return true
  }

  /**
   * @param {number} a
   * @param {number} b
   * @return {boolean}
   */
  isConnected(a, b) {
    return this.#find(a) === this.#find(b)
  }

  /**
   * @return {number}
   */
  components() {
    return this.#count
  }

  #find(server) {
    let root = server
    while (this.#parent[root] !== root) root = this.#parent[root]
    // Path compression: point every server on the way straight at the root.
    while (server !== root) {
      const next = this.#parent[server]
      this.#parent[server] = root
      server = next
    }
    return root
  }
}

/**
 * Every bridge, by one depth-first search. number[s] is when s was first
 * reached, low[s] the smallest number its subtree reaches without the link
 * it came in by. A tree link is critical when the child's low value is still
 * above the parent's number.
 */
function findBridges(n, connections) {
  const links = Array.from({ length: n }, () => [])
  connections.forEach(([a, b], index) => {
    links[a].push([b, index])
    links[b].push([a, index])
  })
  const number = new Array(n).fill(-1)
  const low = new Array(n).fill(0)
  const critical = []
  let clock = 0
  for (let start = 0; start < n; start++) {
    if (number[start] !== -1) continue
    number[start] = low[start] = clock++
    // An explicit stack of [server, link it came in by, next neighbour].
    const stack = [[start, -1, 0]]
    while (stack.length) {
      const top = stack[stack.length - 1]
      const [server, via] = top
      if (top[2] < links[server].length) {
        const [next, link] = links[server][top[2]]
        top[2] += 1
        if (link === via) continue
        if (number[next] === -1) {
          number[next] = low[next] = clock++
          stack.push([next, link, 0])
        } else {
          low[server] = Math.min(low[server], number[next])
        }
        continue
      }
      stack.pop()
      if (stack.length) {
        const parent = stack[stack.length - 1][0]
        low[parent] = Math.min(low[parent], low[server])
        if (low[server] > number[parent]) critical.push([parent, server])
      }
    }
  }
  return critical
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number} n
 * @param {number[][]} connections
 * @return {number[][]}
 */
var criticalConnections = function(n, connections) {
  return findBridges(n, connections)
}
