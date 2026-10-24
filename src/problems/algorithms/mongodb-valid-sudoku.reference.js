// One pass over the cells with a set per row, column and box. Level 1 stops at
// the first repeat; level 2 counts every value per unit, then reports each
// cell whose value repeats in any of its three units. Level 3 fills the board
// by backtracking over the empty cells, with the same sets kept up to date.

// ---- level 1 ----------------------------------------------------------
/**
 * @param {character[][]} board
 * @return {boolean}
 */
var isValidSudoku = function(board) {
  const seen = new Set()
  for (let r = 0; r < 9; r += 1) {
    for (let c = 0; c < 9; c += 1) {
      const digit = board[r][c]
      if (digit === '.') continue
      // One key per unit the cell belongs to.
      const box = `${Math.floor(r / 3)},${Math.floor(c / 3)}`
      const keys = [`row ${r} ${digit}`, `col ${c} ${digit}`, `box ${box} ${digit}`]
      if (keys.some((key) => seen.has(key))) return false
      keys.forEach((key) => seen.add(key))
    }
  }
  return true
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[][]} board
 * @return {number[][]}
 */
var findConflicts = function(board) {
  const n = board.length
  const k = Math.round(Math.sqrt(n))
  const counts = new Map()
  const unitKeys = (r, c, value) => [
    `r${r}:${value}`,
    `c${c}:${value}`,
    `b${Math.floor(r / k)},${Math.floor(c / k)}:${value}`,
  ]
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      const value = board[r][c]
      if (value === 0) continue
      for (const key of unitKeys(r, c, value)) counts.set(key, (counts.get(key) ?? 0) + 1)
    }
  }
  const conflicts = []
  for (let r = 0; r < n; r += 1) {
    // row by row, so the answer comes out sorted
    for (let c = 0; c < n; c += 1) {
      const value = board[r][c]
      if (value !== 0 && unitKeys(r, c, value).some((key) => counts.get(key) > 1)) {
        conflicts.push([r, c])
      }
    }
  }
  return conflicts
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {character[][]} board
 * @return {void} Do not return anything, modify board in-place instead.
 */
var solveSudoku = function(board) {
  const rows = Array.from({ length: 9 }, () => new Set())
  const cols = Array.from({ length: 9 }, () => new Set())
  const boxes = Array.from({ length: 9 }, () => new Set())
  const empty = []
  const boxOf = (r, c) => Math.floor(r / 3) * 3 + Math.floor(c / 3)
  for (let r = 0; r < 9; r += 1) {
    for (let c = 0; c < 9; c += 1) {
      const digit = board[r][c]
      if (digit === '.') {
        empty.push([r, c])
      } else {
        rows[r].add(digit)
        cols[c].add(digit)
        boxes[boxOf(r, c)].add(digit)
      }
    }
  }

  const fill = (at) => {
    if (at === empty.length) return true
    const [r, c] = empty[at]
    const b = boxOf(r, c)
    for (const digit of '123456789') {
      if (rows[r].has(digit) || cols[c].has(digit) || boxes[b].has(digit)) continue
      board[r][c] = digit
      rows[r].add(digit)
      cols[c].add(digit)
      boxes[b].add(digit)
      if (fill(at + 1)) return true
      rows[r].delete(digit)
      cols[c].delete(digit)
      boxes[b].delete(digit)
    }
    board[r][c] = '.'
    return false
  }

  fill(0)
}
