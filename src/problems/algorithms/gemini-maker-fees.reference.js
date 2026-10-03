// Most profit from any number of round trips with a fee per trip, LeetCode
// 714. Two running values are enough: the best cash at the end of the day
// holding nothing, and the best cash holding one unit.

/**
 * @param {number[]} prices
 * @param {number} fee
 * @return {number}
 */
var maxProfit = function(prices, fee) {
  let flat = 0 // best cash so far with no position open
  let holding = -prices[0] // best cash so far with one unit held
  for (let i = 1; i < prices.length; i += 1) {
    // Selling today pays the fee once for the whole round trip.
    flat = Math.max(flat, holding + prices[i] - fee)
    holding = Math.max(holding, flat - prices[i])
  }
  return flat
}
