// A lazy merge. Every input iterator is read one value ahead, and next() hands
// out the smallest lookahead, dropping the equal ones on other inputs too.
// Nothing is copied. The lookaheads sit in a min-heap, so a call costs O(log k)
// for k inputs, which is O(1) for the two inputs of level 1.

/**
 * Given by the interviewer. Do not change it. Yields its values in strictly
 * increasing order, each one once.
 */
class ListIterator {
  constructor(values) {
    this.values = values
    this.index = 0
  }

  hasNext() {
    return this.index < this.values.length
  }

  next() {
    if (!this.hasNext()) throw new Error('No elements left')
    const value = this.values[this.index]
    this.index += 1
    return value
  }
}

/** A binary min-heap of [value, index] pairs, ordered by value, then index. */
class PairHeap {
  constructor() {
    this.items = []
  }

  get size() {
    return this.items.length
  }

  peek() {
    return this.items[0]
  }

  #less(a, b) {
    return a[0] < b[0] || (a[0] === b[0] && a[1] < b[1])
  }

  push(item) {
    const items = this.items
    items.push(item)
    let child = items.length - 1
    while (child > 0) {
      const parent = (child - 1) >> 1
      if (!this.#less(items[child], items[parent])) break
      ;[items[parent], items[child]] = [items[child], items[parent]]
      child = parent
    }
  }

  pop() {
    const items = this.items
    const top = items[0]
    const last = items.pop()
    if (items.length > 0) {
      items[0] = last
      let parent = 0
      for (;;) {
        const left = 2 * parent + 1
        const right = left + 1
        let smallest = parent
        if (left < items.length && this.#less(items[left], items[smallest])) smallest = left
        if (right < items.length && this.#less(items[right], items[smallest])) smallest = right
        if (smallest === parent) break
        ;[items[parent], items[smallest]] = [items[smallest], items[parent]]
        parent = smallest
      }
    }
    return top
  }
}

/**
 * Level 1 passes two lists, level 2 any number. The heap holds one
 * [lookahead value, input index] pair per input that has values left.
 * @param {...number[]} lists
 */
var UnionIterator = function(...lists) {
  this.iterators = lists.map((values) => new ListIterator(values))
  this.heap = new PairHeap()
  this.iterators.forEach((source, index) => this.refill(index))
}

UnionIterator.prototype.refill = function(index) {
  const source = this.iterators[index]
  if (source.hasNext()) this.heap.push([source.next(), index])
}

// ---- level 1 ----------------------------------------------------------
/**
 * @return {boolean}
 */
UnionIterator.prototype.hasNext = function() {
  // Reads state only, so calling it twice in a row is safe.
  return this.heap.size > 0
}

/**
 * @return {number}
 */
UnionIterator.prototype.next = function() {
  const [value, index] = this.heap.pop()
  this.refill(index)
  // The same value may be the lookahead of other inputs too. Each input is
  // strictly increasing, so those copies are all at the top now.
  while (this.heap.size > 0 && this.heap.peek()[0] === value) {
    const [, other] = this.heap.pop()
    this.refill(other)
  }
  return value
}

// ---- level 2 ----------------------------------------------------------
// Nothing new: the constructor above already takes any number of lists.
