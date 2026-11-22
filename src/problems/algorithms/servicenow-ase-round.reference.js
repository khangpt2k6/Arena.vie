// One interview round, four questions. Levels 2 and 3 are the same trick:
// follow "next" pointers with a slow and a fast walker until they meet, then
// walk again from the start to find where the loop begins.

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[]} nums
 * @return {number}
 */
var singleNumber = function(nums) {
  // x ^ x == 0 and x ^ 0 == x, so every pair cancels out.
  let result = 0
  for (const value of nums) result ^= value
  return result
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[]} nums
 * @return {number}
 */
var findDuplicate = function(nums) {
  // Read nums as a linked list where index i points to nums[i]. No value is
  // 0, so index 0 is the head, and the repeated value is the index two
  // different arrows point at: the start of the loop.
  let slow = 0
  let fast = 0
  do {
    slow = nums[slow]
    fast = nums[nums[fast]]
  } while (slow !== fast)
  slow = 0
  while (slow !== fast) {
    slow = nums[slow]
    fast = nums[fast]
  }
  return slow
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number} head
 * @param {number[]} nxt
 * @return {number}
 */
var detectCycle = function(head, nxt) {
  let slow = head
  let fast = head
  while (fast !== -1 && nxt[fast] !== -1) {
    slow = nxt[slow]
    fast = nxt[nxt[fast]]
    if (slow === fast) {
      // The head and the meeting point are the same number of steps away
      // from the start of the loop.
      let a = head
      while (a !== fast) {
        a = nxt[a]
        fast = nxt[fast]
      }
      return a
    }
  }
  return -1
}

// ---- level 4 ----------------------------------------------------------
/**
 * @param {number[][]} grid
 * @param {number} k
 * @return {boolean}
 */
var zombiesWin = function(grid, k) {
  const rows = grid.length
  const cols = grid[0].length
  let humans = 0
  let frontier = []
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === 1) humans++
      if (grid[r][c] === 2) frontier.push([r, c])
    }
  }
  const bitten = new Set()
  let years = 0
  // Every zombie spreads at once, so a breadth-first search by year.
  while (humans > 0 && frontier.length > 0 && years < k) {
    years++
    const fresh = []
    for (const [r, c] of frontier) {
      for (const [nr, nc] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
        const key = nr * cols + nc
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue
        if (grid[nr][nc] !== 1 || bitten.has(key)) continue
        bitten.add(key)
        fresh.push([nr, nc])
      }
    }
    humans -= fresh.length
    frontier = fresh
  }
  return humans === 0
}
