// Three versions of the stock question, each one pass over the prices: one
// trade, any number of trades, then at most k trades.

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[]} prices
 * @return {number}
 */
var maxProfit = function(prices) {
  // The best sale on day i buys at the cheapest price seen before it.
  let cheapest = prices[0]
  let best = 0
  for (const price of prices) {
    cheapest = Math.min(cheapest, price)
    best = Math.max(best, price - cheapest)
  }
  return best
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[]} prices
 * @return {number}
 */
var maxProfitMany = function(prices) {
  // Any rise from a low to a high is the sum of the daily rises inside it,
  // so taking every daily rise collects all of them.
  let total = 0
  for (let i = 1; i < prices.length; i += 1) {
    total += Math.max(0, prices[i] - prices[i - 1])
  }
  return total
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number} k
 * @param {number[]} prices
 * @return {number}
 */
var maxProfitK = function(k, prices) {
  // With k at least half the days, the limit never binds: level 2.
  if (2 * k >= prices.length) return maxProfitMany(prices)
  // buy[j]: best cash holding a share, on the j-th buy.
  // sell[j]: best cash after the j-th sale.
  const buy = new Array(k + 1).fill(-Infinity)
  const sell = new Array(k + 1).fill(0)
  for (const price of prices) {
    for (let j = 1; j <= k; j += 1) {
      buy[j] = Math.max(buy[j], sell[j - 1] - price)
      sell[j] = Math.max(sell[j], buy[j] + price)
    }
  }
  return sell[k]
}
