// A limit order book for one pair, LeetCode 1801. Resting bids sit in a max
// heap and resting asks in a min heap, so the best price on the other side is
// always on top. An incoming order eats from the top while prices cross, and
// any rest of it joins its own side of the book.

const MOD = 1000000007

/** A binary heap of [price, amount] entries, best first by `better`. */
class Book {
  constructor(better) {
    this.items = []
    this.better = better
  }

  get size() {
    return this.items.length
  }

  top() {
    return this.items[0]
  }

  push(entry) {
    const items = this.items
    items.push(entry)
    let i = items.length - 1
    while (i > 0) {
      const up = (i - 1) >> 1
      if (!this.better(items[i][0], items[up][0])) break
      ;[items[i], items[up]] = [items[up], items[i]]
      i = up
    }
  }

  pop() {
    const items = this.items
    const last = items.pop()
    if (!items.length) return
    items[0] = last
    let i = 0
    for (;;) {
      const left = 2 * i + 1
      const right = left + 1
      let best = i
      if (left < items.length && this.better(items[left][0], items[best][0])) best = left
      if (right < items.length && this.better(items[right][0], items[best][0])) best = right
      if (best === i) break
      ;[items[i], items[best]] = [items[best], items[i]]
      i = best
    }
  }
}

/**
 * @param {number[][]} orders
 * @return {number}
 */
var backlogAfter = function(orders) {
  const bids = new Book((a, b) => a > b) // highest bid on top
  const asks = new Book((a, b) => a < b) // lowest ask on top
  for (const [price, size, side] of orders) {
    let amount = size
    const [other, own, crosses] =
      side === 0 ? [asks, bids, (resting) => resting <= price] : [bids, asks, (resting) => resting >= price]
    while (amount > 0 && other.size && crosses(other.top()[0])) {
      const resting = other.top()
      const filled = Math.min(amount, resting[1])
      amount -= filled
      resting[1] -= filled
      if (resting[1] === 0) other.pop()
    }
    if (amount > 0) own.push([price, amount])
  }
  // At most 10^5 orders of 10^9 each, so the plain sum stays below 2^53.
  let total = 0
  for (const book of [bids, asks]) for (const entry of book.items) total += entry[1]
  return total % MOD
}
