// Level 1 walks the board from every cell and backs out of dead ends. Level 2
// puts every word into one trie and walks the board once, so words that share
// a prefix share the work.

const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1]]

// ---- level 1 ----------------------------------------------------------
/**
 * @param {character[][]} board
 * @param {string} word
 * @return {boolean}
 */
var exist = function(board, word) {
  if (!enoughLetters(board, word)) return false
  for (let row = 0; row < board.length; row++) {
    for (let col = 0; col < board[0].length; col++) {
      if (spells(board, row, col, word, 0)) return true
    }
  }
  return false
}

function enoughLetters(board, word) {
  const have = new Map()
  for (const line of board) {
    for (const letter of line) have.set(letter, (have.get(letter) || 0) + 1)
  }
  for (const letter of word) {
    const left = (have.get(letter) || 0) - 1
    if (left < 0) return false
    have.set(letter, left)
  }
  return true
}

function spells(board, row, col, word, at) {
  if (!inside(board, row, col) || board[row][col] !== word[at]) return false
  if (at === word.length - 1) return true
  board[row][col] = '#' // in use on this path
  const found = STEPS.some(([dr, dc]) => spells(board, row + dr, col + dc, word, at + 1))
  board[row][col] = word[at]
  return found
}

function inside(board, row, col) {
  return row >= 0 && row < board.length && col >= 0 && col < board[0].length
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {character[][]} board
 * @param {string[]} words
 * @return {string[]}
 */
var findWords = function(board, words) {
  const trie = buildTrie(words)
  const found = []
  for (let row = 0; row < board.length; row++) {
    for (let col = 0; col < board[0].length; col++) {
      collect(board, row, col, trie, found)
    }
  }
  return found
}

function buildTrie(words) {
  const trie = { next: new Map(), word: null }
  for (const word of words) {
    let node = trie
    for (const letter of word) {
      if (!node.next.has(letter)) node.next.set(letter, { next: new Map(), word: null })
      node = node.next.get(letter)
    }
    node.word = word
  }
  return trie
}

function collect(board, row, col, above, found) {
  if (!inside(board, row, col)) return
  const letter = board[row][col]
  const node = above.next.get(letter)
  if (!node) return
  if (node.word !== null) {
    found.push(node.word) // report a word once
    node.word = null
  }
  board[row][col] = '#'
  for (const [dr, dc] of STEPS) collect(board, row + dr, col + dc, node, found)
  board[row][col] = letter
  if (node.next.size === 0 && node.word === null) above.next.delete(letter) // never walk here again
}
