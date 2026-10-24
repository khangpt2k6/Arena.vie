// Running totals for the mean, a count per value for the mode, and two heaps
// around the middle for the median. Nothing ever sorts the whole stream, so a
// query costs O(1) or O(log n) however long the stream gets.

/** A binary heap ordered by `before(a, b)`: true when a belongs above b. */
class Heap {
  #items = []

  constructor(before) {
    this.before = before
  }

  get length() {
    return this.#items.length
  }

  peek() {
    return this.#items[0]
  }

  push(item) {
    const items = this.#items
    items.push(item)
    let child = items.length - 1
    while (child > 0) {
      const parent = (child - 1) >> 1
      if (!this.before(items[child], items[parent])) break
      ;[items[child], items[parent]] = [items[parent], items[child]]
      child = parent
    }
  }

  pop() {
    const items = this.#items
    const top = items[0]
    const last = items.pop()
    if (items.length > 0) {
      items[0] = last
      let parent = 0
      for (;;) {
        let best = parent
        for (const child of [2 * parent + 1, 2 * parent + 2]) {
          if (child < items.length && this.before(items[child], items[best])) best = child
        }
        if (best === parent) break
        ;[items[best], items[parent]] = [items[parent], items[best]]
        parent = best
      }
    }
    return top
  }
}

/**
 * One half of the stream as a heap, with removals done lazily. A removed
 * value stays in the heap until it reaches the top, and `size` counts only
 * the values still live. The top is always live.
 */
class SideHeap {
  #heap
  #dead = new Map() // value -> copies removed but still in #heap
  size = 0

  constructor(before) {
    this.#heap = new Heap(before)
  }

  top() {
    return this.#heap.peek()
  }

  push(value) {
    this.#heap.push(value)
    this.size += 1
  }

  pop() {
    const value = this.#heap.pop()
    this.size -= 1
    this.#prune()
    return value
  }

  discard(value) {
    this.#dead.set(value, (this.#dead.get(value) ?? 0) + 1)
    this.size -= 1
    this.#prune()
  }

  #prune() {
    while (this.#heap.length > 0 && (this.#dead.get(this.top()) ?? 0) > 0) {
      this.#dead.set(this.top(), this.#dead.get(this.top()) - 1)
      this.#heap.pop()
    }
  }
}

class StreamStats {
  #count = 0
  #total = 0
  #seen = new Map() // value -> how many copies are in the stream
  // [copies, value] pairs, most copies then smallest value on top. A pair
  // whose copies no longer match #seen is stale and is dropped at the top.
  #modes = new Heap((a, b) => a[0] > b[0] || (a[0] === b[0] && a[1] < b[1]))
  #low = new SideHeap((a, b) => a > b) // the smaller half, largest on top
  #high = new SideHeap((a, b) => a < b) // the larger half, smallest on top

  // ---- level 1 ----------------------------------------------------------
  add(num) {
    this.#count += 1
    this.#total += num
    this.#countValue(num, 1)
    if (this.#low.size === 0 || num <= this.#low.top()) this.#low.push(num)
    else this.#high.push(num)
    this.#rebalance()
  }

  mean() {
    return this.#total / this.#count
  }

  mode() {
    while (this.#modes.peek()[0] !== (this.#seen.get(this.#modes.peek()[1]) ?? 0)) this.#modes.pop()
    return this.#modes.peek()[1]
  }

  // ---- level 2 ----------------------------------------------------------
  median() {
    // #low holds the extra value when the count is odd.
    if (this.#low.size > this.#high.size) return this.#low.top()
    return (this.#low.top() + this.#high.top()) / 2
  }

  // ---- level 3 ----------------------------------------------------------
  remove(num) {
    if ((this.#seen.get(num) ?? 0) === 0) return false
    this.#count -= 1
    this.#total -= num
    this.#countValue(num, -1)
    // Every value in #low is at most #low.top() and every value in #high is
    // at least it, so this picks a half that really holds a copy.
    if (num <= this.#low.top()) this.#low.discard(num)
    else this.#high.discard(num)
    this.#rebalance()
    return true
  }

  #countValue(num, delta) {
    const copies = (this.#seen.get(num) ?? 0) + delta
    this.#seen.set(num, copies)
    if (copies > 0) this.#modes.push([copies, num])
  }

  #rebalance() {
    // Keep #low the same size as #high or one bigger.
    if (this.#low.size > this.#high.size + 1) this.#high.push(this.#low.pop())
    else if (this.#low.size < this.#high.size) this.#low.push(this.#high.pop())
  }
}
