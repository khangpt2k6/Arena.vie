// Coin change three ways, all bottom-up so a large amount never recurses:
// the fewest packs, the number of combinations, and one fewest-pack purchase
// rebuilt from the same table the first level fills.

const fewestTable = (coins, amount) => {
  // best[a] = fewest packs that make exactly a, or amount + 1 if none do.
  const best = new Array(amount + 1).fill(amount + 1)
  best[0] = 0
  for (let a = 1; a <= amount; a++) {
    for (const c of coins) {
      if (c <= a && best[a - c] + 1 < best[a]) best[a] = best[a - c] + 1
    }
  }
  return best
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[]} coins
 * @param {number} amount
 * @return {number}
 */
var coinChange = function(coins, amount) {
  const best = fewestTable(coins, amount)
  return best[amount] <= amount ? best[amount] : -1
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[]} coins
 * @param {number} amount
 * @return {number}
 */
var countWays = function(coins, amount) {
  // Coins in the outer loop: each combination is counted once, in the order
  // the coins are listed, so 1 + 2 and 2 + 1 are the same.
  const ways = new Array(amount + 1).fill(0)
  ways[0] = 1
  for (const c of coins) {
    for (let a = c; a <= amount; a++) ways[a] += ways[a - c]
  }
  return ways[amount]
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number[]} coins
 * @param {number} amount
 * @return {number[]}
 */
var fewestPacks = function(coins, amount) {
  const best = fewestTable(coins, amount)
  if (best[amount] > amount) return []
  // Take the largest pack that keeps the count optimal, every time. The
  // first pack is then the largest any optimal purchase can start with, and
  // the rest follows by the same argument on what is left.
  const largestFirst = [...coins].sort((a, b) => b - a)
  const packs = []
  let left = amount
  while (left > 0) {
    for (const c of largestFirst) {
      if (c <= left && best[left - c] === best[left] - 1) {
        packs.push(c)
        left -= c
        break
      }
    }
  }
  return packs
}
