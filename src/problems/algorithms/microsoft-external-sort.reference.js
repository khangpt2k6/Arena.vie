// Sorting more data than fits in memory, in three steps: merge sorted runs
// with a heap, plan the cheapest merge order when only so many runs fit in
// memory at once, then make the runs longer with replacement selection.

// A binary min-heap. JavaScript has none built in, and every level needs one.
class MinHeap {
  constructor(less) {
    this.items = []
    this.less = less
  }

  get size() {
    return this.items.length
  }

  peek() {
    return this.items[0]
  }

  push(item) {
    const items = this.items
    items.push(item)
    let i = items.length - 1
    while (i > 0) {
      const parent = (i - 1) >> 1
      if (!this.less(items[i], items[parent])) break
      ;[items[i], items[parent]] = [items[parent], items[i]]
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
        let smallest = i
        if (left < items.length && this.less(items[left], items[smallest])) smallest = left
        if (right < items.length && this.less(items[right], items[smallest])) smallest = right
        if (smallest === i) break
        ;[items[i], items[smallest]] = [items[smallest], items[i]]
        i = smallest
      }
    }
    return top
  }
}

const byNumber = (a, b) => a < b

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[][]} lists
 * @return {number[]}
 */
var mergeKSorted = function(lists) {
  // One cursor per list: [value, list index, position]. The heap never holds
  // more than k entries, which is all an external merge keeps in memory too.
  const heap = new MinHeap((a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]))
  lists.forEach((run, i) => {
    if (run.length > 0) heap.push([run[0], i, 0])
  })
  const merged = []
  while (heap.size > 0) {
    const [value, i, pos] = heap.pop()
    merged.push(value)
    if (pos + 1 < lists[i].length) heap.push([lists[i][pos + 1], i, pos + 1])
  }
  return merged
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[]} runSizes
 * @param {number} fanIn
 * @return {number}
 */
var mergeCost = function(runSizes, fanIn) {
  // Huffman with fanIn children: always merge the smallest runs. Empty runs
  // pad the count until every merge, including the first, takes fanIn runs.
  const heap = new MinHeap(byNumber)
  for (const size of runSizes) heap.push(size)
  let count = runSizes.length
  while ((count - 1) % (fanIn - 1) !== 0) {
    heap.push(0)
    count += 1
  }
  let total = 0
  while (heap.size > 1) {
    let merged = 0
    for (let j = 0; j < fanIn; j += 1) merged += heap.pop()
    total += merged
    heap.push(merged)
  }
  return total
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number[]} data
 * @param {number} memory
 * @return {number[][]}
 */
var replacementSelection = function(data, memory) {
  // The heap holds the numbers that can still join the current run. A number
  // read that is smaller than the last one written cannot, so it waits in
  // `frozen` and seeds the next run.
  let heap = new MinHeap(byNumber)
  for (const x of data.slice(0, memory)) heap.push(x)
  let frozen = []
  const runs = []
  let run = []
  for (let i = memory; i < data.length; i += 1) {
    const x = data[i]
    const smallest = heap.pop()
    run.push(smallest)
    if (x >= smallest) heap.push(x)
    else frozen.push(x)
    if (heap.size === 0) {
      runs.push(run)
      run = []
      heap = new MinHeap(byNumber)
      for (const y of frozen) heap.push(y)
      frozen = []
    }
  }
  // Input is done: drain the current run, then the frozen numbers.
  while (heap.size > 0) run.push(heap.pop())
  if (run.length > 0) runs.push(run)
  if (frozen.length > 0) runs.push(frozen.sort((a, b) => a - b))
  return runs
}
