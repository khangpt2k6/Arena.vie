// Grid search three ways. Level 1 flood fills one island and grows it one ring
// of water at a time until it touches the other island. Level 2 grows every
// island at once and remembers which island reached each water cell first.
// Level 3 is a shortest path where land costs 0 and water costs 1, so a deque
// (0-1 BFS) replaces the plain queue. Every fill is iterative: a recursive one
// runs out of stack on a 300 by 300 island.

const STEPS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
]

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[][]} grid
 * @return {number}
 */
var shortestBridge = function(grid) {
  const rows = grid.length
  const cols = grid[0].length
  const seen = grid.map((row) => row.map(() => false))
  let first = null
  for (let r = 0; r < rows && !first; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === 1) {
        first = [r, c]
        break
      }
    }
  }
  seen[first[0]][first[1]] = true
  const island = []
  const stack = [first]
  while (stack.length) {
    const [r, c] = stack.pop()
    island.push([r, c])
    for (const [dr, dc] of STEPS) {
      const nr = r + dr
      const nc = c + dc
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !seen[nr][nc] && grid[nr][nc] === 1) {
        seen[nr][nc] = true
        stack.push([nr, nc])
      }
    }
  }
  // Grow the island one ring of water at a time.
  let frontier = island
  let flips = 0
  while (frontier.length) {
    const ring = []
    for (const [r, c] of frontier) {
      for (const [dr, dc] of STEPS) {
        const nr = r + dr
        const nc = c + dc
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || seen[nr][nc]) continue
        if (grid[nr][nc] === 1) return flips // touched the other island
        seen[nr][nc] = true
        ring.push([nr, nc])
      }
    }
    frontier = ring
    flips += 1
  }
  return -1
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[][]} grid
 * @return {number}
 */
var shortestBridgeAny = function(grid) {
  const rows = grid.length
  const cols = grid[0].length
  const owner = grid.map((row) => row.map(() => -1)) // island that reached the cell first
  const dist = grid.map((row) => row.map(() => 0)) // water cells flipped to get here
  const queue = []
  let islands = 0
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] !== 1 || owner[r][c] !== -1) continue
      owner[r][c] = islands
      const stack = [[r, c]]
      while (stack.length) {
        const [cr, cc] = stack.pop()
        queue.push([cr, cc])
        for (const [dr, dc] of STEPS) {
          const nr = cr + dr
          const nc = cc + dc
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] === 1 && owner[nr][nc] === -1) {
            owner[nr][nc] = islands
            stack.push([nr, nc])
          }
        }
      }
      islands += 1
    }
  }
  let best = rows * cols
  for (let head = 0; head < queue.length; head++) {
    const [r, c] = queue[head]
    for (const [dr, dc] of STEPS) {
      const nr = r + dr
      const nc = c + dc
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue
      if (owner[nr][nc] === -1) {
        owner[nr][nc] = owner[r][c]
        dist[nr][nc] = dist[r][c] + 1
        queue.push([nr, nc])
      } else if (owner[nr][nc] !== owner[r][c]) {
        // Two islands' search areas meet across this edge.
        best = Math.min(best, dist[r][c] + dist[nr][nc])
      }
    }
  }
  return best
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number[][]} grid
 * @param {number[]} start
 * @param {number[]} goal
 * @return {number}
 */
var minFlipsToGoal = function(grid, start, goal) {
  const rows = grid.length
  const cols = grid[0].length
  const cost = grid.map((row) => row.map(() => Infinity))
  cost[start[0]][start[1]] = 0
  // The deque as two buckets: `front` holds cells at the current distance d,
  // `back` cells at d + 1. A free step stays in front, a flip goes to back.
  let front = [[0, start[0], start[1]]]
  let back = []
  while (front.length || back.length) {
    if (!front.length) {
      front = back.reverse()
      back = []
    }
    const [d, r, c] = front.pop()
    if (d > cost[r][c]) continue // a cheaper way here was found already
    if (r === goal[0] && c === goal[1]) return d
    for (const [dr, dc] of STEPS) {
      const nr = r + dr
      const nc = c + dc
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue
      const step = 1 - grid[nr][nc] // land is free, water costs a flip
      if (d + step < cost[nr][nc]) {
        cost[nr][nc] = d + step
        if (step === 0) front.push([d, nr, nc])
        else back.push([d + 1, nr, nc])
      }
    }
  }
  return cost[goal[0]][goal[1]]
}
