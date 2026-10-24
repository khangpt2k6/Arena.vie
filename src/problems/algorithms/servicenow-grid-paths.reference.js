// Grid DP three ways, moving only right or down: the cheapest total cost,
// the number of routes around blocked tiles, and the cheapest route itself,
// rebuilt from a table of cost-to-finish.

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[][]} grid
 * @return {number}
 */
var minPathSum = function(grid) {
  // One row of the table is enough: row[j] holds the cheapest cost to reach
  // (i, j), from above (old row[j]) or from the left (row[j - 1]).
  const n = grid[0].length
  const row = new Array(n).fill(0)
  for (let i = 0; i < grid.length; i++) {
    for (let j = 0; j < n; j++) {
      const cost = grid[i][j]
      if (i === 0 && j === 0) row[j] = cost
      else if (i === 0) row[j] = row[j - 1] + cost
      else if (j === 0) row[j] = row[j] + cost
      else row[j] = Math.min(row[j], row[j - 1]) + cost
    }
  }
  return row[n - 1]
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[][]} obstacleGrid
 * @return {number}
 */
var uniquePathsWithObstacles = function(obstacleGrid) {
  const n = obstacleGrid[0].length
  const ways = new Array(n).fill(0)
  ways[0] = 1
  for (const line of obstacleGrid) {
    for (let j = 0; j < n; j++) {
      if (line[j]) ways[j] = 0
      else if (j > 0) ways[j] += ways[j - 1]
    }
  }
  return ways[n - 1]
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number[][]} grid
 * @return {string}
 */
var cheapestRoute = function(grid) {
  // rest[i][j] = cheapest cost from (i, j) to the bottom right, both ends
  // included. Then walk from the top left, taking 'D' whenever going down is
  // still optimal, since 'D' sorts before 'R'.
  const m = grid.length
  const n = grid[0].length
  const rest = Array.from({ length: m }, () => new Array(n).fill(0))
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      let best
      if (i === m - 1 && j === n - 1) best = 0
      else if (i === m - 1) best = rest[i][j + 1]
      else if (j === n - 1) best = rest[i + 1][j]
      else best = Math.min(rest[i + 1][j], rest[i][j + 1])
      rest[i][j] = grid[i][j] + best
    }
  }
  const moves = []
  let i = 0
  let j = 0
  while (i < m - 1 || j < n - 1) {
    if (i < m - 1 && (j === n - 1 || rest[i + 1][j] <= rest[i][j + 1])) {
      moves.push('D')
      i += 1
    } else {
      moves.push('R')
      j += 1
    }
  }
  return moves.join('')
}
