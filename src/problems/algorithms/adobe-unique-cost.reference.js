// Values only ever go up, so sweep them from small to large. At level 1 every
// step costs the same, so it does not matter which copy moves: each value just
// goes to the first free slot at or above it. At level 2 it does matter. When
// several elements are waiting for the same slot, the one that is most
// expensive to move takes it, and everyone else moves up one step and pays for
// it. A max heap of the waiting costs, plus their running sum, does that in
// O(n log n) without ever walking the gaps between values.

class MaxHeap {
  constructor() {
    this.items = []
  }

  get size() {
    return this.items.length
  }

  push(value) {
    const items = this.items
    items.push(value)
    let i = items.length - 1
    while (i > 0) {
      const parent = (i - 1) >> 1
      if (items[parent] >= items[i]) break
      ;[items[parent], items[i]] = [items[i], items[parent]]
      i = parent
    }
  }

  pop() {
    const items = this.items
    const top = items[0]
    const last = items.pop()
    if (items.length > 0) {
      items[0] = last
      let i = 0
      for (;;) {
        const left = 2 * i + 1
        const right = left + 1
        let largest = i
        if (left < items.length && items[left] > items[largest]) largest = left
        if (right < items.length && items[right] > items[largest]) largest = right
        if (largest === i) break
        ;[items[largest], items[i]] = [items[i], items[largest]]
        i = largest
      }
    }
    return top
  }
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[]} nums
 * @return {number}
 */
var minIncrementForUnique = function(nums) {
  let moves = 0
  let nextFree = -Infinity
  for (let value of [...nums].sort((a, b) => a - b)) {
    if (value < nextFree) {
      moves += nextFree - value
      value = nextFree
    }
    nextFree = value + 1
  }
  return moves
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[]} nums
 * @param {number[]} costs
 * @return {number}
 */
var minCostToMakeUnique = function(nums, costs) {
  const order = nums.map((_, index) => index).sort((a, b) => nums[a] - nums[b])
  const waiting = new MaxHeap() // costs of the elements without a slot yet
  let waitingCost = 0 // their sum: the price of moving them all one step
  let total = 0
  let i = 0
  let slot = 0
  while (i < order.length || waiting.size > 0) {
    // Nobody is waiting, so jump straight to the next value.
    if (waiting.size === 0) slot = nums[order[i]]
    while (i < order.length && nums[order[i]] === slot) {
      waiting.push(costs[order[i]])
      waitingCost += costs[order[i]]
      i += 1
    }
    // The most expensive waiting element stays at this slot.
    waitingCost -= waiting.pop()
    // Everyone still waiting moves up one value.
    total += waitingCost
    slot += 1
  }
  return total
}
