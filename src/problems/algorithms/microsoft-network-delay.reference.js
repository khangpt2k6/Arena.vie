// Three questions about one replication network. Links are one way, so each
// goes into the adjacency list once, from u to v. Levels 1 and 2 are Dijkstra
// with a binary heap; level 3 caps the number of links, which Dijkstra cannot
// do on its own, so it relaxes every link once per allowed hop instead.

/** A binary min heap ordered by `less(a, b)`. JavaScript has none built in. */
class MinHeap {
  constructor(less) {
    this.less = less
    this.items = []
  }

  get size() {
    return this.items.length
  }

  push(item) {
    const items = this.items
    items.push(item)
    let i = items.length - 1
    while (i > 0) {
      const parent = (i - 1) >> 1
      if (!this.less(items[i], items[parent])) break
      ;[items[i], items[parent]] = [items[parent], items[i]]
      i = parent
    }
  }

  pop() {
    const items = this.items
    const top = items[0]
    const last = items.pop()
    if (items.length > 0) {
      items[0] = last
      let i = 0
      for (;;) {
        const left = 2 * i + 1
        const right = left + 1
        let smallest = i
        if (left < items.length && this.less(items[left], items[smallest])) smallest = left
        if (right < items.length && this.less(items[right], items[smallest])) smallest = right
        if (smallest === i) break
        ;[items[i], items[smallest]] = [items[smallest], items[i]]
        i = smallest
      }
    }
    return top
  }
}

/** links[u] holds [v, w] for every link out of u. Nodes are 1 to n. */
function buildLinks(n, times) {
  const links = Array.from({ length: n + 1 }, () => [])
  for (const [u, v, w] of times) links[u].push([v, w])
  return links
}

/** Element by element, and a prefix comes first, like Python lists. */
function routeLess(a, b) {
  const shared = Math.min(a.length, b.length)
  for (let i = 0; i < shared; i += 1) {
    if (a[i] !== b[i]) return a[i] < b[i]
  }
  return a.length < b.length
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[][]} times
 * @param {number} n
 * @param {number} k
 * @return {number}
 */
var networkDelayTime = function(times, n, k) {
  const links = buildLinks(n, times)
  const dist = new Array(n + 1).fill(-1)
  const heap = new MinHeap((a, b) => a[0] < b[0])
  heap.push([0, k])
  while (heap.size > 0) {
    const [d, u] = heap.pop()
    if (dist[u] >= 0) continue // an older, longer entry for a node already settled
    dist[u] = d
    for (const [v, w] of links[u]) {
      if (dist[v] < 0) heap.push([d + w, v])
    }
  }
  let slowest = 0
  for (let node = 1; node <= n; node += 1) {
    if (dist[node] < 0) return -1
    slowest = Math.max(slowest, dist[node])
  }
  return slowest
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[][]} times
 * @param {number} n
 * @param {number} k
 * @param {number} target
 * @return {number[]}
 */
var fastestRoute = function(times, n, k, target) {
  // The heap orders whole labels: time, then links, then the route itself,
  // so the first label popped for a node is the one the tie rule wants.
  const links = buildLinks(n, times)
  const settled = new Array(n + 1).fill(false)
  const heap = new MinHeap((a, b) => {
    if (a.time !== b.time) return a.time < b.time
    if (a.route.length !== b.route.length) return a.route.length < b.route.length
    return routeLess(a.route, b.route)
  })
  heap.push({ time: 0, route: [k] })
  while (heap.size > 0) {
    const { time, route } = heap.pop()
    const u = route[route.length - 1]
    if (settled[u]) continue
    settled[u] = true
    if (u === target) return route
    for (const [v, w] of links[u]) {
      if (!settled[v]) heap.push({ time: time + w, route: [...route, v] })
    }
  }
  return []
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number[][]} times
 * @param {number} n
 * @param {number} k
 * @param {number} target
 * @param {number} stops
 * @return {number}
 */
var cheapestWithinStops = function(times, n, k, target, stops) {
  // Round r leaves cost[v] as the fastest time over at most r links. Reading
  // from last round's copy keeps one round from chaining two links together.
  const cost = new Array(n + 1).fill(Infinity)
  cost[k] = 0
  for (let round = 0; round <= stops; round += 1) {
    const previous = cost.slice()
    for (const [u, v, w] of times) {
      if (previous[u] + w < cost[v]) cost[v] = previous[u] + w
    }
  }
  return cost[target] === Infinity ? -1 : cost[target]
}
