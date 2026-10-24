// Search the game tree with backtracking: place a mark, check only the lines
// through that cell, recurse, take the mark back. Whose turn it is follows
// from the counts (X moves first), so the board alone decides what can
// happen next. That is what makes level 3 fast: the same position is reached
// by many move orders, so remember its answer the first time.

/** Every run of k cells in a row, column or diagonal, as flat indexes. */
const linesOf = (rows, cols, k) => {
  const out = []
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
        const endR = r + dr * (k - 1)
        const endC = c + dc * (k - 1)
        if (endR < 0 || endR >= rows || endC < 0 || endC >= cols) continue
        const line = []
        for (let i = 0; i < k; i += 1) line.push((r + dr * i) * cols + c + dc * i)
        out.push(line)
      }
    }
  }
  return out
}

const solve = (board, k) => {
  const rows = board.length
  const cols = board[0].length
  const cells = board.join('').split('')
  const lines = linesOf(rows, cols, k)
  const through = cells.map(() => [])
  for (const line of lines) for (const index of line) through[index].push(line)

  const won = (mark) => lines.some((line) => line.every((i) => cells[i] === mark))
  // A board that is already over has one way to finish: no more moves.
  if (won('X')) return [1, 0, 0]
  if (won('O')) return [0, 1, 0]
  if (!cells.includes('.')) return [0, 0, 1]

  const memo = new Map()
  let xs = cells.filter((ch) => ch === 'X').length
  let os = cells.filter((ch) => ch === 'O').length

  const count = () => {
    const key = cells.join('')
    const hit = memo.get(key)
    if (hit) return hit
    const mark = xs === os ? 'X' : 'O'
    let xWins = 0
    let oWins = 0
    let draws = 0
    const empty = []
    for (let i = 0; i < cells.length; i += 1) if (cells[i] === '.') empty.push(i)
    for (const i of empty) {
      cells[i] = mark
      if (mark === 'X') xs += 1
      else os += 1
      if (through[i].some((line) => line.every((j) => cells[j] === mark))) {
        if (mark === 'X') xWins += 1
        else oWins += 1
      } else if (empty.length === 1) {
        draws += 1
      } else {
        const [a, b, c] = count()
        xWins += a
        oWins += b
        draws += c
      }
      cells[i] = '.' // backtrack
      if (mark === 'X') xs -= 1
      else os -= 1
    }
    const result = [xWins, oWins, draws]
    memo.set(key, result)
    return result
  }

  return count()
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string[]} board
 * @return {number}
 */
var countGames = function(board) {
  const [x, o, d] = solve(board, 3)
  return x + o + d
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string[]} board
 * @return {number[]}
 */
var countOutcomes = function(board) {
  return solve(board, 3)
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {string[]} board
 * @param {number} k
 * @return {number[]}
 */
var countOutcomesK = function(board, k) {
  return solve(board, k)
}
