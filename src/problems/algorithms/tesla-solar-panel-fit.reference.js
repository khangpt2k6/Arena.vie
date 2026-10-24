// Three questions about free space on a roof grid (0 free, 1 blocked).
// Level 1 answers "is this window empty?" in O(1) with a 2D prefix sum of
// blocked cells. Level 2 is the classic square DP: the largest free square
// ending at a cell is one more than the smallest of its three neighbours'.
// Level 3 treats each row as the floor of a histogram of free heights and
// finds the largest rectangle in each histogram with a stack.

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[][]} grid
 * @param {number} height
 * @param {number} width
 * @return {number[]}
 */
var firstFit = function(grid, height, width) {
  const rows = grid.length
  const cols = grid[0].length
  // blocked[r][c] = blocked cells in the rectangle above and left of (r, c)
  const blocked = Array.from({ length: rows + 1 }, () => new Array(cols + 1).fill(0))
  for (let r = 0; r < rows; r++) {
    let run = 0
    for (let c = 0; c < cols; c++) {
      run += grid[r][c]
      blocked[r + 1][c + 1] = blocked[r][c + 1] + run
    }
  }
  for (let r = 0; r + height <= rows; r++) {
    for (let c = 0; c + width <= cols; c++) {
      const inside =
        blocked[r + height][c + width] - blocked[r][c + width] - blocked[r + height][c] + blocked[r][c]
      if (inside === 0) return [r, c]
    }
  }
  return [-1, -1]
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[][]} grid
 * @return {number}
 */
var largestSquare = function(grid) {
  const cols = grid[0].length
  let best = 0
  let above = new Array(cols + 1).fill(0) // square sides for the row above, shifted by one
  for (const row of grid) {
    const here = new Array(cols + 1).fill(0)
    for (let c = 0; c < cols; c++) {
      if (row[c] === 0) {
        here[c + 1] = 1 + Math.min(above[c], above[c + 1], here[c])
        best = Math.max(best, here[c + 1])
      }
    }
    above = here
  }
  return best
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number[][]} grid
 * @return {number}
 */
var largestRectangle = function(grid) {
  const cols = grid[0].length
  const heights = new Array(cols).fill(0)
  let best = 0
  for (const row of grid) {
    for (let c = 0; c < cols; c++) heights[c] = row[c] === 0 ? heights[c] + 1 : 0
    // Largest rectangle in the histogram: a stack of increasing bars.
    const stack = []
    for (let c = 0; c <= cols; c++) {
      const h = c < cols ? heights[c] : 0
      while (stack.length && heights[stack[stack.length - 1]] >= h) {
        const top = stack.pop()
        const left = stack.length ? stack[stack.length - 1] + 1 : 0
        best = Math.max(best, heights[top] * (c - left))
      }
      stack.push(c)
    }
  }
  return best
}
