// Pick exactly k items and score the smaller of the two shop totals. Ranking
// the items one by one fails (two items that each cover the other's weak shop
// beat one item that is decent at both), so this is a small knapsack: for
// every count of items and every first shop total, keep the best second shop
// total. Values are at most 50, so the totals stay small.

const UNREACHED = -1e6

function addItem(fewer, more, a, b) {
  // Every pick of one item fewer, plus this item, is a pick in `more`.
  for (let s = 0; s < fewer.length; s++) {
    if (fewer[s] + b > more[s + a]) more[s + a] = fewer[s] + b
  }
}

/**
 * @param {number[]} shop1
 * @param {number[]} shop2
 * @param {number} k
 * @return {number}
 */
var findMaxMinValueUsingKElements = function(shop1, shop2, k) {
  let top = 0
  for (const a of shop1) top = Math.max(top, a)
  // best[c][s]: the largest shop2 total over picks of c items whose shop1
  // total is exactly s. A pick of c items reaches at most top * c.
  const best = [[0]]
  for (let c = 1; c <= k; c++) best.push(new Array(top * c + 1).fill(UNREACHED))
  for (let i = 0; i < shop1.length; i++) {
    // Largest count first, so this item joins a pick at most once.
    for (let c = Math.min(i + 1, k); c >= 1; c--) {
      addItem(best[c - 1], best[c], shop1[i], shop2[i])
    }
  }
  let answer = 0
  best[k].forEach((t, s) => {
    if (t >= 0) answer = Math.max(answer, Math.min(s, t))
  })
  return answer
}
