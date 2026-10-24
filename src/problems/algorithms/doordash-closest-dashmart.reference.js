// Closest DashMart three ways. Every level is one breadth first search that
// starts from all the DashMarts at once, so the cost is O(rows * cols) for the
// whole city no matter how many locations are asked about.

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]]

// dist[r][c] = steps from (r, c) to its closest DashMart, -1 if none.
const distances = (city) => {
  const rows = city.length
  const cols = city[0].length
  const dist = city.map((row) => row.map(() => -1))
  const queue = []
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (city[r][c] === 'D') {
        dist[r][c] = 0
        queue.push([r, c])
      }
    }
  }
  // An array with a moving head is a queue without shift()'s O(n) cost.
  for (let head = 0; head < queue.length; head++) {
    const [r, c] = queue[head]
    for (const [dr, dc] of DIRS) {
      const nr = r + dr
      const nc = c + dc
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && city[nr][nc] !== 'X' && dist[nr][nc] === -1) {
        dist[nr][nc] = dist[r][c] + 1
        queue.push([nr, nc])
      }
    }
  }
  return dist
}

const onMap = (city, r, c) => r >= 0 && r < city.length && c >= 0 && c < city[0].length

// ---- level 1 ----------------------------------------------------------
/**
 * @param {character[][]} city
 * @param {number[][]} locations
 * @return {number[]}
 */
var closestDashMart = function(city, locations) {
  const dist = distances(city)
  // Off the map or on a blocked road: no answer.
  return locations.map(([r, c]) => (onMap(city, r, c) && city[r][c] !== 'X' ? dist[r][c] : -1))
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {character[][]} city
 * @param {number[][]} locations
 * @return {number[]}
 */
var closestDashMartAnywhere = function(city, locations) {
  // A blocked start may step onto an open neighbour once. Its distance is
  // one more than the best open neighbour's. Other blocked cells stay
  // blocked, so nothing else about the search changes.
  const dist = distances(city)
  return locations.map(([r, c]) => {
    if (!onMap(city, r, c)) return -1
    if (city[r][c] !== 'X') return dist[r][c]
    let best = -1
    for (const [dr, dc] of DIRS) {
      const nr = r + dr
      const nc = c + dc
      if (onMap(city, nr, nc) && city[nr][nc] !== 'X' && dist[nr][nc] >= 0) {
        if (best === -1 || dist[nr][nc] + 1 < best) best = dist[nr][nc] + 1
      }
    }
    return best
  })
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {character[][]} city
 * @return {number[]}
 */
var busiestDashMart = function(city) {
  // The same search, carrying which DashMart each cell is closest to. A
  // cell reached at the same distance from two different owners is a tie,
  // and a tie spreads: anything reached through it is tied as well.
  const rows = city.length
  const cols = city[0].length
  const dist = city.map((row) => row.map(() => -1))
  const owner = city.map((row) => row.map(() => -1)) // DashMart index, -2 for a tie
  const marts = []
  const queue = []
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (city[r][c] === 'D') {
        dist[r][c] = 0
        owner[r][c] = marts.length
        marts.push([r, c])
        queue.push([r, c])
      }
    }
  }
  for (let head = 0; head < queue.length; head++) {
    const [r, c] = queue[head]
    for (const [dr, dc] of DIRS) {
      const nr = r + dr
      const nc = c + dc
      if (!onMap(city, nr, nc) || city[nr][nc] === 'X' || city[nr][nc] === 'D') continue
      if (dist[nr][nc] === -1) {
        dist[nr][nc] = dist[r][c] + 1
        owner[nr][nc] = owner[r][c]
        queue.push([nr, nc])
      } else if (dist[nr][nc] === dist[r][c] + 1 && owner[nr][nc] !== owner[r][c]) {
        owner[nr][nc] = -2
      }
    }
  }
  const served = marts.map(() => 0)
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (city[r][c] === 'C' && owner[r][c] >= 0) served[owner[r][c]] += 1
    }
  }
  let best = -1
  served.forEach((count, i) => {
    // marts is in row-major order, so the first maximum wins ties.
    if (count > 0 && (best === -1 || count > served[best])) best = i
  })
  return best >= 0 ? marts[best] : [-1, -1]
}
