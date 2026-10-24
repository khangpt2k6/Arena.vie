// Work backwards from the goal. need[i][j] is the least health the player
// must have on stepping into cell (i, j) to finish alive. From a cell the moves
// are right or down, so only the cheaper of the two has to be survived, and the
// cell's own value is added on arrival:
//   need[i][j] = max(1, min(need[i + 1][j], need[i][j + 1]) - dungeon[i][j])
// The max(1, ...) is what a forward DP gets wrong: a big potion later cannot
// pay for dropping to 0 earlier. One row of the table is enough. O(m * n).

/**
 * @param {number[][]} dungeon
 * @return {number}
 */
var calculateMinimumHP = function(dungeon) {
  const rows = dungeon.length
  const cols = dungeon[0].length
  // need[j] holds row i + 1 while row i is filled in, right to left.
  const need = new Array(cols + 1).fill(Infinity)
  need[cols - 1] = 1 // standing below the goal: 1 health is enough
  for (let i = rows - 1; i >= 0; i -= 1) {
    const row = dungeon[i]
    for (let j = cols - 1; j >= 0; j -= 1) {
      const cheaper = Math.min(need[j], need[j + 1])
      need[j] = Math.max(1, cheaper - row[j])
    }
    need[cols] = Infinity
  }
  return need[0]
}
