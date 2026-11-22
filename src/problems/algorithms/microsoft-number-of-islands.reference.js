// Islands four ways: count them, measure the biggest, keep the count while
// land is added one cell at a time, then count the different shapes. Levels
// 1, 2 and 4 flood fill with an explicit queue, so a grid that is all land
// cannot overflow the call stack. Level 3 never floods: union find merges
// islands as cells join them.

const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1]]

// Turn the island holding (row, col) into water and return its cells.
function flood(grid, row, col, land, water) {
  const rows = grid.length
  const cols = grid[0].length
  grid[row][col] = water
  const queue = [[row, col]]
  // An index instead of shift(): shift() is O(n) on a JavaScript array.
  for (let head = 0; head < queue.length; head += 1) {
    const [r, c] = queue[head]
    for (const [dr, dc] of STEPS) {
      const nr = r + dr
      const nc = c + dc
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] === land) {
        // Mark on the way in, not on the way out, or a cell joins the queue
        // once per neighbour that sees it.
        grid[nr][nc] = water
        queue.push([nr, nc])
      }
    }
  }
  return queue
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {character[][]} grid
 * @return {number}
 */
var numIslands = function(grid) {
  let count = 0
  for (let row = 0; row < grid.length; row += 1) {
    for (let col = 0; col < grid[0].length; col += 1) {
      if (grid[row][col] === '1') {
        flood(grid, row, col, '1', '0')
        count += 1
      }
    }
  }
  return count
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[][]} grid
 * @return {number}
 */
var maxAreaOfIsland = function(grid) {
  let best = 0
  for (let row = 0; row < grid.length; row += 1) {
    for (let col = 0; col < grid[0].length; col += 1) {
      if (grid[row][col] === 1) best = Math.max(best, flood(grid, row, col, 1, 0).length)
    }
  }
  return best
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number} m
 * @param {number} n
 * @param {number[][]} positions
 * @return {number[]}
 */
var numIslands2 = function(m, n, positions) {
  // parent[i] is -1 for water. A land cell points toward its island's root,
  // and a root points to itself.
  const parent = new Array(m * n).fill(-1)
  const find = (i) => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]] // path halving
      i = parent[i]
    }
    return i
  }

  let islands = 0
  const answer = []
  for (const [row, col] of positions) {
    const cell = row * n + col
    if (parent[cell] !== -1) {
      answer.push(islands) // already land: nothing changes
      continue
    }
    parent[cell] = cell
    islands += 1
    for (const [dr, dc] of STEPS) {
      const nr = row + dr
      const nc = col + dc
      if (nr >= 0 && nr < m && nc >= 0 && nc < n && parent[nr * n + nc] !== -1) {
        const a = find(cell)
        const b = find(nr * n + nc)
        if (a !== b) {
          parent[a] = b
          islands -= 1 // two islands just became one
        }
      }
    }
    answer.push(islands)
  }
  return answer
}

// ---- level 4 ----------------------------------------------------------
/**
 * @param {number[][]} grid
 * @return {number}
 */
var numDistinctIslands = function(grid) {
  // A shape is an island's cells measured from the first cell the scan meets.
  // Slid anywhere else, the copy is met first at the matching cell and gives
  // the same offsets. A turned or flipped copy does not.
  const shapes = new Set()
  for (let row = 0; row < grid.length; row += 1) {
    for (let col = 0; col < grid[0].length; col += 1) {
      if (grid[row][col] !== 1) continue
      const offsets = flood(grid, row, col, 1, 0).map(([r, c]) => `${r - row},${c - col}`)
      // Sorted, so the key does not depend on the order the fill met the cells.
      shapes.add(offsets.sort().join(' '))
    }
  }
  return shapes.size
}
