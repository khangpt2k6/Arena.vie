// Topological order with a min-heap. A student can join the line once their
// parent stands in it, and the students who can join right now are exactly the
// ones whose parent already stands there (or who have no parent). Taking the
// smallest of them every time gives the smallest lineup: any other choice puts
// a bigger number at this position, and taking the smallest never blocks
// anybody, because joining only frees more students. O(n log n).

class MinHeap {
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
      const up = (i - 1) >> 1
      if (items[up] <= value) break
      items[i] = items[up]
      i = up
    }
    items[i] = value
  }

  pop() {
    const items = this.items
    const top = items[0]
    const last = items.pop()
    if (items.length > 0) {
      let i = 0
      for (;;) {
        const left = 2 * i + 1
        if (left >= items.length) break
        const right = left + 1
        const child = right < items.length && items[right] < items[left] ? right : left
        if (items[child] >= last) break
        items[i] = items[child]
        i = child
      }
      items[i] = last
    }
    return top
  }
}

/**
 * @param {number[]} parent
 * @return {number[]}
 */
var studentLineup = function(parent) {
  const n = parent.length
  const children = Array.from({ length: n }, () => [])
  const ready = new MinHeap()
  for (let student = 0; student < n; student += 1) {
    if (parent[student] === -1) ready.push(student)
    else children[parent[student]].push(student)
  }
  const line = []
  while (ready.size > 0) {
    const student = ready.pop()
    line.push(student)
    for (const child of children[student]) ready.push(child)
  }
  return line
}
