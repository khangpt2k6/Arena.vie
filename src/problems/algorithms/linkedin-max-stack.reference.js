// A stack that also answers "what is the largest value" and can remove it.
// Every pushed value gets an id. The stack keeps [value, id] in push order and
// a max-heap keeps the same entries ordered by value, then by newest id. An
// entry removed through one structure is marked dead and skipped by the other
// when it reaches the top: lazy deletion, so nothing is searched for.

// Binary max-heap of [value, id]: larger value first, then larger (newer) id.
function above(a, b) {
  return a[0] > b[0] || (a[0] === b[0] && a[1] > b[1])
}

function heapPush(heap, entry) {
  heap.push(entry)
  let child = heap.length - 1
  while (child > 0) {
    const parent = (child - 1) >> 1
    if (!above(heap[child], heap[parent])) break
    ;[heap[child], heap[parent]] = [heap[parent], heap[child]]
    child = parent
  }
}

function heapPop(heap) {
  const top = heap[0]
  const last = heap.pop()
  if (heap.length > 0) {
    heap[0] = last
    let parent = 0
    for (;;) {
      const left = 2 * parent + 1
      const right = left + 1
      let best = parent
      if (left < heap.length && above(heap[left], heap[best])) best = left
      if (right < heap.length && above(heap[right], heap[best])) best = right
      if (best === parent) break
      ;[heap[best], heap[parent]] = [heap[parent], heap[best]]
      parent = best
    }
  }
  return top
}

var MaxStack = function() {
  this.stack = [] // [value, id], push order
  this.heap = []
  this.dead = new Set() // ids already removed through the other structure
  this.nextId = 0
}

MaxStack.prototype.cleanStack = function() {
  while (this.dead.has(this.stack[this.stack.length - 1][1])) {
    this.dead.delete(this.stack.pop()[1])
  }
}

MaxStack.prototype.cleanHeap = function() {
  while (this.dead.has(this.heap[0][1])) {
    this.dead.delete(heapPop(this.heap)[1])
  }
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number} x
 * @return {void}
 */
MaxStack.prototype.push = function(x) {
  const entry = [x, this.nextId]
  this.nextId += 1
  this.stack.push(entry)
  heapPush(this.heap, entry)
}

/**
 * @return {number}
 */
MaxStack.prototype.pop = function() {
  this.cleanStack()
  const [value, id] = this.stack.pop()
  this.dead.add(id) // the heap still holds it
  return value
}

/**
 * @return {number}
 */
MaxStack.prototype.top = function() {
  this.cleanStack()
  return this.stack[this.stack.length - 1][0]
}

/**
 * @return {number}
 */
MaxStack.prototype.peekMax = function() {
  this.cleanHeap()
  return this.heap[0][0]
}

// ---- level 2 ----------------------------------------------------------
/**
 * @return {number}
 */
MaxStack.prototype.popMax = function() {
  this.cleanHeap()
  const [value, id] = heapPop(this.heap)
  this.dead.add(id) // the stack still holds it
  return value
}
