// Knapsack over cents. Prices arrive as dollars in floating point, so the
// first job is to turn every amount into a whole number of cents, rounding
// rather than truncating: 1.15 * 100 is 114.99999999999999 in floating point.

const cents = (dollars) => Math.round(dollars * 100)

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[]} calories
 * @param {number[]} prices
 * @param {number} budget
 * @return {number}
 */
var maxCalories = function(calories, prices, budget) {
  // best[b] = most calories for at most b cents, using the items seen so
  // far, each at most once. Walking b downwards keeps an item from being
  // counted twice in the same pass.
  const cap = cents(budget)
  const best = new Array(cap + 1).fill(0)
  calories.forEach((cal, i) => {
    const cost = cents(prices[i])
    for (let b = cap; b >= cost; b--) {
      if (best[b - cost] + cal > best[b]) best[b] = best[b - cost] + cal
    }
  })
  return best[cap]
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[]} calories
 * @param {number[]} prices
 * @param {number} budget
 * @return {number}
 */
var maxCaloriesUnlimited = function(calories, prices, budget) {
  // The same table, walked upwards: best[b - cost] may already hold this
  // item, which is exactly what buying another copy means.
  const cap = cents(budget)
  const best = new Array(cap + 1).fill(0)
  calories.forEach((cal, i) => {
    const cost = cents(prices[i])
    for (let b = cost; b <= cap; b++) {
      if (best[b - cost] + cal > best[b]) best[b] = best[b - cost] + cal
    }
  })
  return best[cap]
}
