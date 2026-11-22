// Kosaraju's two passes find the zones. A zone is trapped when roads come
// into it from other zones and none go out, so level 2 only has to look at
// the roads whose two ends sit in different zones.

function zoneOf(n, connections) {
  const out = Array.from({ length: n }, () => [])
  const back = Array.from({ length: n }, () => [])
  for (const [a, b] of connections) {
    out[a].push(b)
    back[b].push(a)
  }

  // Pass 1: list the cities in the order their search finishes. An explicit
  // stack, so a 2,000 city chain needs no deep recursion.
  const seen = new Array(n).fill(false)
  const finished = []
  for (let start = 0; start < n; start++) {
    if (seen[start]) continue
    seen[start] = true
    const stack = [[start, 0]]
    while (stack.length) {
      const top = stack[stack.length - 1]
      const city = top[0]
      if (top[1] < out[city].length) {
        const nxt = out[city][top[1]]
        top[1] += 1
        if (!seen[nxt]) {
          seen[nxt] = true
          stack.push([nxt, 0])
        }
      } else {
        stack.pop()
        finished.push(city)
      }
    }
  }

  // Pass 2: last finished first, walk the roads backwards. Each walk stays
  // inside one zone, because every zone it could leak into was already
  // labelled.
  const zone = new Array(n).fill(-1)
  let label = 0
  for (let i = finished.length - 1; i >= 0; i--) {
    const start = finished[i]
    if (zone[start] !== -1) continue
    zone[start] = label
    const stack = [start]
    while (stack.length) {
      const city = stack.pop()
      for (const prev of back[city]) {
        if (zone[prev] === -1) {
          zone[prev] = label
          stack.push(prev)
        }
      }
    }
    label += 1
  }
  return zone
}

function groupsOf(n, zone, keep) {
  // Cities go in increasing order, and a zone's list starts when its
  // smallest city is reached, so the zones come out ordered too.
  const members = new Map()
  for (let city = 0; city < n; city++) {
    if (!keep(zone[city])) continue
    if (!members.has(zone[city])) members.set(zone[city], [])
    members.get(zone[city]).push(city)
  }
  return [...members.values()]
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number} n
 * @param {number[][]} connections
 * @return {number[][]}
 */
var findZones = function(n, connections) {
  const zone = zoneOf(n, connections)
  return groupsOf(n, zone, () => true)
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number} n
 * @param {number[][]} connections
 * @return {number[][]}
 */
var findTrappedZones = function(n, connections) {
  const zone = zoneOf(n, connections)
  const entered = new Set()
  const left = new Set()
  for (const [a, b] of connections) {
    if (zone[a] !== zone[b]) {
      left.add(zone[a])
      entered.add(zone[b])
    }
  }
  return groupsOf(n, zone, (z) => entered.has(z) && !left.has(z))
}
