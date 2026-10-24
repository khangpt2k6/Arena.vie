// Longest strictly rising route in a grid. A rising route can never come back
// to a cell, so the grid is a DAG. Visiting cells from the highest value down
// means every higher neighbour is finished before a cell needs it: the same
// answer as a memoised DFS, with no recursion to run out of.

// Up, left, right, down: the neighbours in (row, col) order.
const DIRS = [[-1, 0], [0, -1], [0, 1], [1, 0]]

// longest[r][c] = cells in the longest rising route that starts at (r, c).
const longestFrom = (matrix) => {
  const rows = matrix.length
  const cols = matrix[0].length
  const longest = matrix.map((row) => row.map(() => 1))
  const cells = []
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push([r, c])
  cells.sort((a, b) => matrix[b[0]][b[1]] - matrix[a[0]][a[1]])
  for (const [r, c] of cells) {
    for (const [dr, dc] of DIRS) {
      const nr = r + dr
      const nc = c + dc
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && matrix[nr][nc] > matrix[r][c]) {
        if (longest[nr][nc] + 1 > longest[r][c]) longest[r][c] = longest[nr][nc] + 1
      }
    }
  }
  return longest
}

const maxOf = (grid) => {
  let best = 0
  for (const row of grid) for (const v of row) if (v > best) best = v
  return best
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[][]} matrix
 * @return {number}
 */
var longestIncreasingPath = function(matrix) {
  return maxOf(longestFrom(matrix))
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[][]} matrix
 * @return {number[][]}
 */
var longestIncreasingRoute = function(matrix) {
  // Start at the first cell, row by row, that begins a longest route. Then
  // always step to the first neighbour, by (row, col), that is higher and
  // still has one fewer cell to go. Each choice is forced by the tie rule,
  // because two routes that differ first at step i are ordered by their
  // cells at step i.
  const rows = matrix.length
  const cols = matrix[0].length
  const longest = longestFrom(matrix)
  const best = maxOf(longest)
  let r = 0
  let c = 0
  search: for (r = 0; r < rows; r++) {
    for (c = 0; c < cols; c++) if (longest[r][c] === best) break search
  }
  const route = [[r, c]]
  while (longest[r][c] > 1) {
    for (const [dr, dc] of DIRS) {
      const nr = r + dr
      const nc = c + dc
      if (
        nr >= 0 && nr < rows && nc >= 0 && nc < cols &&
        matrix[nr][nc] > matrix[r][c] && longest[nr][nc] === longest[r][c] - 1
      ) {
        r = nr
        c = nc
        break
      }
    }
    route.push([r, c])
  }
  return route
}
