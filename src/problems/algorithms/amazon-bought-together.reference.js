// Counting with hash maps. Level 1 counts products, level 2 counts the
// pairs inside each order, level 3 counts only the pairs that include one
// product. Every tie is broken by the ids themselves, so ranking by count
// and then by id does all the work.

const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0)

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string[]} orders
 * @return {string}
 */
var mostPurchased = function(orders) {
  const counts = new Map()
  for (const order of orders) {
    for (const p of order.split(' ')) counts.set(p, (counts.get(p) || 0) + 1)
  }
  let best = null
  for (const [p, c] of counts) {
    if (best === null || c > counts.get(best) || (c === counts.get(best) && p < best)) best = p
  }
  return best
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string[]} orders
 * @return {string[]}
 */
var mostFrequentPair = function(orders) {
  const counts = new Map() // "a b" with a < b -> number of orders
  for (const order of orders) {
    // Sorting first means every pair comes out as (smaller, larger).
    const items = order.split(' ').sort(cmp)
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const key = items[i] + ' ' + items[j]
        counts.set(key, (counts.get(key) || 0) + 1)
      }
    }
  }
  let best = null
  let bestCount = 0
  for (const [key, c] of counts) {
    // A space sorts before every id character, so comparing the joined
    // keys compares a first, then b.
    if (c > bestCount || (c === bestCount && key < best)) {
      best = key
      bestCount = c
    }
  }
  return best === null ? [] : best.split(' ')
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {string[]} orders
 * @param {string} product
 * @param {number} k
 * @return {string[]}
 */
var boughtWith = function(orders, product, k) {
  const counts = new Map()
  for (const order of orders) {
    const items = order.split(' ')
    if (!items.includes(product)) continue
    for (const p of items) if (p !== product) counts.set(p, (counts.get(p) || 0) + 1)
  }
  return [...counts.keys()].sort((a, b) => counts.get(b) - counts.get(a) || cmp(a, b)).slice(0, k)
}
