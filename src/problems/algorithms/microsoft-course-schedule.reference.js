// Dependencies are edges of a directed graph, and every level is Kahn's
// algorithm: count the unmet dependencies of each node, start from the nodes
// with none, and release a node's dependents as it finishes. A cycle is
// whatever never gets released.

function buildGraph(numJobs, dependencies) {
  const dependents = Array.from({ length: numJobs }, () => [])
  const waiting = new Array(numJobs).fill(0) // unmet dependencies per job
  for (const [job, before] of dependencies) {
    dependents[before].push(job)
    waiting[job] += 1
  }
  return { dependents, waiting }
}

// A small binary min-heap of job ids. JavaScript has none built in.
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
      const parent = (i - 1) >> 1
      if (items[parent] <= items[i]) break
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
        let smallest = i
        if (left < items.length && items[left] < items[smallest]) smallest = left
        if (right < items.length && items[right] < items[smallest]) smallest = right
        if (smallest === i) break
        ;[items[smallest], items[i]] = [items[i], items[smallest]]
        i = smallest
      }
    }
    return top
  }
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number} numJobs
 * @param {number[][]} dependencies
 * @return {boolean}
 */
var canFinish = function(numJobs, dependencies) {
  const { dependents, waiting } = buildGraph(numJobs, dependencies)
  const ready = []
  for (let job = 0; job < numJobs; job += 1) {
    if (waiting[job] === 0) ready.push(job)
  }
  // An array with a read index is a queue without shift(), which is O(n).
  let head = 0
  while (head < ready.length) {
    const job = ready[head]
    head += 1
    for (const after of dependents[job]) {
      waiting[after] -= 1
      if (waiting[after] === 0) ready.push(after)
    }
  }
  // A job on a cycle waits on itself, so it never reaches zero.
  return head === numJobs
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number} numJobs
 * @param {number[][]} dependencies
 * @return {number[]}
 */
var jobOrder = function(numJobs, dependencies) {
  const { dependents, waiting } = buildGraph(numJobs, dependencies)
  // Of all the jobs that are ready, the smallest id runs first, which makes
  // the order unique.
  const ready = new MinHeap()
  for (let job = 0; job < numJobs; job += 1) {
    if (waiting[job] === 0) ready.push(job)
  }
  const order = []
  while (ready.size > 0) {
    const job = ready.pop()
    order.push(job)
    for (const after of dependents[job]) {
      waiting[after] -= 1
      if (waiting[after] === 0) ready.push(after)
    }
  }
  return order.length === numJobs ? order : []
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {string[][]} results
 * @return {string[]}
 */
var finishOrder = function(results) {
  const after = new Map()
  const waiting = new Map()
  for (const pair of results) {
    for (const racer of pair) {
      if (!after.has(racer)) {
        after.set(racer, new Set())
        waiting.set(racer, 0)
      }
    }
  }
  for (const [first, second] of results) {
    if (!after.get(first).has(second)) { // a repeated result is one edge
      after.get(first).add(second)
      waiting.set(second, waiting.get(second) + 1)
    }
  }

  const ready = [...after.keys()].filter((racer) => waiting.get(racer) === 0)
  const order = []
  let ambiguous = false
  while (ready.length > 0) {
    // Two racers ready at once means nothing says which of them finished
    // first. Keep going anyway: a conflict outranks it.
    if (ready.length > 1) ambiguous = true
    const racer = ready.pop()
    order.push(racer)
    for (const slower of after.get(racer)) {
      waiting.set(slower, waiting.get(slower) - 1)
      if (waiting.get(slower) === 0) ready.push(slower)
    }
  }

  if (order.length < after.size) return ['INVALID']
  if (ambiguous) return ['INCOMPLETE']
  return order
}
