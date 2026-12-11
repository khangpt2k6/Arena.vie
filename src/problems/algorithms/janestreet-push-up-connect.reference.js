// One engine for all three levels. A column is an array from its top disc
// down to the newest one, so a push is a push(), and the disc in row r of a
// column of height h sits at index h - 1 - r. The columns live in a Map keyed
// by column number, which is what lets level 3 drop the edges of the board.

// Drop one disc in at the bottom. A full column loses its top disc.
function pushDisc(stacks, player, column, rows) {
  if (!stacks.has(column)) stacks.set(column, [])
  const stack = stacks.get(column)
  stack.push(player)
  if (rows !== null && stack.length > rows) stack.shift()
}

function discAt(stacks, row, column) {
  const stack = stacks.get(column)
  if (stack === undefined || row >= stack.length) return ''
  return stack[stack.length - 1 - row]
}

// How many equal discs sit side by side through this cell, counted up to k.
function rowRun(stacks, row, column, k) {
  const player = discAt(stacks, row, column)
  let run = 1
  for (const step of [-1, 1]) {
    let c = column + step
    while (run < k && discAt(stacks, row, c) === player) {
      run++
      c += step
    }
  }
  return run
}

// Who has k in a line right after a push into this column.
function winnersAfter(stacks, column, k) {
  const stack = stacks.get(column)
  const top = stack.length - 1
  const won = new Set()
  // Up the column: the old discs moved together, so only the run that starts
  // at the new disc can be longer than it was.
  let bottom = 1
  while (bottom < k && bottom < stack.length && stack[top - bottom] === stack[top]) bottom++
  if (bottom >= k) won.add(stack[top])
  // Along the rows: every row this column reaches holds a different disc now.
  for (let row = 0; row < stack.length; row++) {
    if (rowRun(stacks, row, column, k) >= k) won.add(discAt(stacks, row, column))
  }
  return won
}

function firstWinnerOn(k, players, columns, rows) {
  const stacks = new Map()
  for (let i = 0; i < columns.length; i++) {
    pushDisc(stacks, players[i], columns[i], rows)
    const won = winnersAfter(stacks, columns[i], k)
    if (won.size > 0) return [i + 1, won.has('B') ? 1 : 0, won.has('R') ? 1 : 0]
  }
  return [-1, 0, 0]
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number} rows
 * @param {number} cols
 * @param {string} players
 * @param {number[]} columns
 * @return {string[]}
 */
var finalBoard = function(rows, cols, players, columns) {
  const stacks = new Map()
  for (let i = 0; i < columns.length; i++) pushDisc(stacks, players[i], columns[i], rows)
  const board = []
  for (let row = rows - 1; row >= 0; row--) { // top row first
    let line = ''
    for (let c = 0; c < cols; c++) line += discAt(stacks, row, c) || '.'
    board.push(line)
  }
  return board
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number} rows
 * @param {number} cols
 * @param {number} k
 * @param {string} players
 * @param {number[]} columns
 * @return {number[]}
 */
var firstWinner = function(rows, cols, k, players, columns) {
  return firstWinnerOn(k, players, columns, rows)
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number} k
 * @param {string} players
 * @param {number[]} columns
 * @return {number[]}
 */
var firstWinnerUnbounded = function(k, players, columns) {
  // No ceiling, so nothing is ever pushed off the top.
  return firstWinnerOn(k, players, columns, null)
}
