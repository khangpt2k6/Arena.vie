// Always sell from the supplier with the most stock left: that unit is the
// most expensive one on offer, and selling it never makes a later unit
// cheaper than it would otherwise be. Level 1 does that one unit at a time
// with a heap. Level 2 sells a whole price band at once.

// A binary max heap of numbers, just enough for level 1.
class MaxHeap {
  constructor(values) {
    this.a = values.slice()
    for (let i = (this.a.length >> 1) - 1; i >= 0; i--) this.down(i)
  }
  top() {
    return this.a[0]
  }
  replaceTop(value) {
    this.a[0] = value
    this.down(0)
  }
  down(i) {
    const a = this.a
    const n = a.length
    for (;;) {
      const l = 2 * i + 1
      const r = l + 1
      let big = i
      if (l < n && a[l] > a[big]) big = l
      if (r < n && a[r] > a[big]) big = r
      if (big === i) return
      ;[a[i], a[big]] = [a[big], a[i]]
      i = big
    }
  }
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[]} supplierStock
 * @param {number} orders
 * @return {number}
 */
var maxRevenue = function(supplierStock, orders) {
  const heap = new MaxHeap(supplierStock)
  let revenue = 0
  for (let k = 0; k < orders; k++) {
    const top = heap.top()
    revenue += top
    heap.replaceTop(top - 1)
  }
  return revenue
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[]} supplierStock
 * @param {number} orders
 * @return {number}
 */
var maxRevenueAtScale = function(supplierStock, orders) {
  // Sorted high to low, the first `width` suppliers share the current top
  // price. Bring all of them down to the next supplier's level in one step,
  // or, if the orders run out first, sell whole rows of `width` units and
  // then a partial row. Every product below stays under 2^53 because
  // `units` is at most `orders` when it is used.
  const stock = [...supplierStock].sort((a, b) => b - a)
  stock.push(0)
  let revenue = 0
  for (let i = 0; i < stock.length - 1 && orders > 0; i++) {
    const width = i + 1
    const top = stock[i]
    const below = stock[i + 1]
    if (top === below) continue
    const units = width * (top - below)
    if (units <= orders) {
      revenue += (units * (top + below + 1)) / 2
      orders -= units
    } else {
      const rows = Math.floor(orders / width)
      const extra = orders % width
      const low = top - rows
      revenue += (width * rows * (top + low + 1)) / 2
      revenue += extra * low
      orders = 0
    }
  }
  return revenue
}
