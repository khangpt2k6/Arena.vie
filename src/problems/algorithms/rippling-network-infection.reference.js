// Three questions about one network. A cable works both ways, so each one goes
// into the adjacency list in both directions. Every walk is a breadth first
// search over an array read by index while it grows, never recursion and never
// shift(), which is O(n) per call.

function neighborsOf(n, connections) {
  const neighbors = Array.from({ length: n }, () => [])
  for (const [a, b] of connections) {
    neighbors[a].push(b)
    neighbors[b].push(a)
  }
  return neighbors
}

/** A component label for every computer, and -1 for a skipped one. */
function componentsOf(neighbors, skip) {
  const label = new Array(neighbors.length).fill(-1)
  let count = 0
  for (let start = 0; start < neighbors.length; start += 1) {
    if (label[start] >= 0 || skip[start]) continue
    label[start] = count
    const queue = [start]
    for (let at = 0; at < queue.length; at += 1) {
      for (const next of neighbors[queue[at]]) {
        if (label[next] < 0 && !skip[next]) {
          label[next] = count
          queue.push(next)
        }
      }
    }
    count += 1
  }
  return { label, count }
}

/** The infected computer that saves the most, the smallest index on a tie. */
function bestOf(infected, saved) {
  let best = -1
  for (const computer of infected) {
    if (best < 0 || saved(computer) > saved(best) || (saved(computer) === saved(best) && computer < best)) {
      best = computer
    }
  }
  return best
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number} n
 * @param {number[][]} connections
 * @param {number[]} infected
 * @return {number}
 */
var infectionTime = function(n, connections, infected) {
  const neighbors = neighborsOf(n, connections)
  // One search seeded with every infected computer at minute 0. A computer is
  // reached first from its nearest source, which is the minute it gets
  // infected.
  const minute = new Array(n).fill(-1)
  for (const computer of infected) minute[computer] = 0
  const queue = [...infected]
  for (let at = 0; at < queue.length; at += 1) {
    const computer = queue[at]
    for (const next of neighbors[computer]) {
      if (minute[next] < 0) {
        minute[next] = minute[computer] + 1
        queue.push(next)
      }
    }
  }
  // Every computer joins the queue exactly once, if it is reached at all.
  if (queue.length < n) return -1
  let longest = 0
  for (const m of minute) longest = Math.max(longest, m)
  return longest
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number} n
 * @param {number[][]} connections
 * @param {number[]} infected
 * @return {number}
 */
var bestToClean = function(n, connections, infected) {
  const { label, count } = componentsOf(neighborsOf(n, connections), new Array(n).fill(false))
  const size = new Array(count).fill(0)
  for (const part of label) size[part] += 1
  const sources = new Array(count).fill(0)
  for (const computer of infected) sources[label[computer]] += 1
  // A cleaned computer only stays clean when nothing else in its component was
  // infected. Then the whole component is saved.
  const saved = (computer) => (sources[label[computer]] === 1 ? size[label[computer]] : 0)
  return bestOf(infected, saved)
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number} n
 * @param {number[][]} connections
 * @param {number[]} infected
 * @return {number}
 */
var bestToIsolate = function(n, connections, infected) {
  const neighbors = neighborsOf(n, connections)
  const isInfected = new Array(n).fill(false)
  for (const computer of infected) isInfected[computer] = true
  // Components of the clean computers alone, and which infected computers
  // have a cable into each one.
  const { label, count } = componentsOf(neighbors, isInfected)
  const size = new Array(count).fill(0)
  for (const part of label) if (part >= 0) size[part] += 1
  const touching = Array.from({ length: count }, () => new Set())
  for (const computer of infected) {
    for (const next of neighbors[computer]) {
      if (!isInfected[next]) touching[label[next]].add(computer)
    }
  }
  // A clean component reached by one infected computer only is saved by
  // removing that one. Reached by two or more, it is lost anyway.
  const saved = new Map()
  for (let part = 0; part < count; part += 1) {
    if (touching[part].size === 1) {
      const [only] = touching[part]
      saved.set(only, (saved.get(only) || 0) + size[part])
    }
  }
  return bestOf(infected, (computer) => saved.get(computer) || 0)
}
