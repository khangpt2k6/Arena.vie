// Three short questions in the shape of one timed assessment. Each one is a
// single pass once the right table is built first.

const COLORS = 'BGR' // the column order of a price row, and the alphabetical order

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number} n
 * @param {number[][]} links
 * @param {number} start
 * @return {number}
 */
var followLinks = function(n, links, start) {
  const target = new Array(n).fill(-1) // where each node's one link goes, -1 for none
  for (const [source, destination] of links) target[source] = destination

  const visited = new Array(n).fill(false)
  let node = start
  visited[node] = true
  // Stop on a node with no link, or on the node whose link points back at
  // something the walk has already stood on.
  while (target[node] !== -1 && !visited[target[node]]) {
    node = target[node]
    visited[node] = true
  }
  return node
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[][]} prices
 * @return {string}
 */
var shirtColors = function(prices) {
  const days = prices.length
  // best[day][color]: the cheapest total for this day through the last day,
  // given this day wears that color. Filled from the last day back, so the
  // plan can be read off from the first day forward.
  const best = prices.map(() => [0, 0, 0])
  for (let day = days - 1; day >= 0; day -= 1) {
    for (let color = 0; color < 3; color += 1) {
      let rest = 0
      if (day + 1 < days) {
        rest = Infinity
        for (let other = 0; other < 3; other += 1) {
          if (other !== color) rest = Math.min(rest, best[day + 1][other])
        }
      }
      best[day][color] = prices[day][color] + rest
    }
  }

  let plan = ''
  let previous = -1
  for (let day = 0; day < days; day += 1) {
    let pick = -1
    // A strictly smaller total is needed to take over, and B, G, R is already
    // alphabetical, so every tie goes to the earlier letter.
    for (let color = 0; color < 3; color += 1) {
      if (color === previous) continue
      if (pick === -1 || best[day][color] < best[day][pick]) pick = color
    }
    previous = pick
    plan += COLORS[pick]
  }
  return plan
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number[]} types
 * @param {number[][]} roads
 * @return {number}
 */
var countShopRoutes = function(types, roads) {
  // near[shop][kind]: how many shops of that kind are one road away.
  const near = types.map(() => [0, 0, 0, 0])
  for (const [a, b] of roads) {
    near[a][types[b]] += 1
    near[b][types[a]] += 1
  }

  let routes = 0
  for (const [a, b] of roads) {
    if (types[a] === types[b]) continue
    // The road a-b is the middle of the route. The two ends must hold the two
    // kinds the middle does not, one on each side.
    const [first, second] = [0, 1, 2, 3].filter((kind) => kind !== types[a] && kind !== types[b])
    const oneWay = near[a][first] * near[b][second] + near[a][second] * near[b][first]
    routes += 2 * oneWay // each route is also walked backwards
  }
  return routes
}
