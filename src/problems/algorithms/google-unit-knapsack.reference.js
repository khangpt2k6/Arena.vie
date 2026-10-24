// Every copy weighs 1, so a bag of size W holds exactly the W most valuable
// copies. No table over the capacity is needed: sort the item types by value
// and take copies from the top until the bag is full.

const byValueDesc = (values, counts) =>
  values.map((value, i) => [value, counts[i]]).sort((a, b) => b[0] - a[0] || b[1] - a[1])

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[]} values
 * @param {number[]} counts
 * @param {number} capacity
 * @return {number}
 */
var maxPackedValue = function(values, counts, capacity) {
  let total = 0
  let room = capacity
  for (const [value, count] of byValueDesc(values, counts)) {
    if (room === 0) break
    const take = Math.min(count, room)
    total += take * value
    room -= take
  }
  return total
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[]} values
 * @param {number[]} counts
 * @param {number[]} capacities
 * @return {number[]}
 */
var maxValues = function(values, counts, capacities) {
  // Sort once. used[k] copies of the k best types are worth worth[k]; a bag
  // of size c takes whole types while they fit, then part of the next.
  const items = byValueDesc(values, counts)
  const used = [0]
  const worth = [0]
  for (const [value, count] of items) {
    used.push(used[used.length - 1] + count)
    worth.push(worth[worth.length - 1] + value * count)
  }
  return capacities.map((capacity) => {
    // Largest k with used[k] <= capacity.
    let lo = 0
    let hi = used.length - 1
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1
      if (used[mid] <= capacity) lo = mid
      else hi = mid - 1
    }
    let best = worth[lo]
    if (lo < items.length) best += (capacity - used[lo]) * items[lo][0]
    return best
  })
}
