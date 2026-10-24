// The k-th largest three ways: one pass over a fixed array, the k closest
// points by the same idea, then a stream that keeps the answer current.
// Level 1 uses quickselect, O(n) on average; levels 2 and 3 keep a heap of
// exactly k items whose root is the one about to fall out.

/** A binary heap ordered by `less`; the root is the item no other is less than. */
class Heap {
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
    const a = this.items
    a.push(item)
    let i = a.length - 1
    while (i > 0) {
      const parent = (i - 1) >> 1
      if (!this.less(a[i], a[parent])) break
      ;[a[i], a[parent]] = [a[parent], a[i]]
      i = parent
    }
  }

  pop() {
    const a = this.items
    const top = a[0]
    const last = a.pop()
    if (a.length) {
      a[0] = last
      this.siftDown(0)
    }
    return top
  }

  /** Pop the root and push `item` in one sift. */
  replace(item) {
    const top = this.items[0]
    this.items[0] = item
    this.siftDown(0)
    return top
  }

  siftDown(i) {
    const a = this.items
    const n = a.length
    for (;;) {
      const left = 2 * i + 1
      const right = left + 1
      let best = i
      if (left < n && this.less(a[left], a[best])) best = left
      if (right < n && this.less(a[right], a[best])) best = right
      if (best === i) return
      ;[a[i], a[best]] = [a[best], a[i]]
      i = best
    }
  }
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[]} nums
 * @param {number} k
 * @return {number}
 */
var findKthLargest = function(nums, k) {
  // Quickselect with a random pivot and a three way partition. The three way
  // split is what keeps an array of one repeated value linear: every copy of
  // the pivot lands in the middle band and is settled at once.
  const a = nums.slice()
  const target = a.length - k // the answer's index in ascending order
  let lo = 0
  let hi = a.length - 1
  while (lo < hi) {
    const pivot = a[lo + Math.floor(Math.random() * (hi - lo + 1))]
    let lt = lo
    let i = lo
    let gt = hi
    while (i <= gt) {
      if (a[i] < pivot) {
        ;[a[lt], a[i]] = [a[i], a[lt]]
        lt += 1
        i += 1
      } else if (a[i] > pivot) {
        ;[a[i], a[gt]] = [a[gt], a[i]]
        gt -= 1
      } else {
        i += 1
      }
    }
    if (target < lt) hi = lt - 1
    else if (target > gt) lo = gt + 1
    else return pivot
  }
  return a[lo]
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[][]} points
 * @param {number} k
 * @return {number[][]}
 */
var kClosest = function(points, k) {
  // A max heap of the k closest so far, keyed on the squared distance. No
  // square root: it keeps the order and stays exact.
  const heap = new Heap((a, b) => a[0] > b[0])
  for (const [x, y] of points) {
    const d = x * x + y * y
    if (heap.size < k) heap.push([d, x, y])
    else if (d < heap.peek()[0]) heap.replace([d, x, y])
  }
  return heap.items.map(([, x, y]) => [x, y])
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number} k
 * @param {number[]} nums
 */
var KthLargest = function(k, nums) {
  // Keep only the k largest values. Everything smaller can never be the k-th
  // largest again, because values are only ever added.
  this.k = k
  this.heap = new Heap((a, b) => a < b)
  for (const x of nums) this.add(x)
}

/**
 * @param {number} val
 * @return {number}
 */
KthLargest.prototype.add = function(val) {
  if (this.heap.size < this.k) this.heap.push(val)
  else if (val > this.heap.peek()) this.heap.replace(val)
  return this.heap.peek()
}
