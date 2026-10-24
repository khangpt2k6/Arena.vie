// A counting semaphore with k permits, replayed as a schedule. A min-heap
// holds the finish times of the workers on the job. Level 1 is first come,
// first served, so the next worker in arrival order simply takes the slot that
// frees first. Levels 2 and 3 pick among everyone waiting, so they step from
// event to event: at each instant, finished workers leave first, then new
// arrivals join the queue, then free slots go to the best waiting worker.

/** A binary heap ordered by `before(a, b)`, true when a comes out first. */
class Heap {
  constructor(before) {
    this.items = []
    this.before = before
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
    let child = items.length - 1
    while (child > 0) {
      const parent = (child - 1) >> 1
      if (!this.before(items[child], items[parent])) break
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
        let best = parent
        if (left < items.length && this.before(items[left], items[best])) best = left
        if (right < items.length && this.before(items[right], items[best])) best = right
        if (best === parent) break
        ;[items[parent], items[best]] = [items[best], items[parent]]
        parent = best
      }
    }
    return top
  }
}

const byArrival = (workers) =>
  workers.map((_, i) => i).sort((a, b) => workers[a][0] - workers[b][0] || a - b)

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number} k
 * @param {number[][]} workers
 * @return {number[]}
 */
var startTimes = function(k, workers) {
  const busyUntil = new Heap((a, b) => a < b)
  const start = new Array(workers.length).fill(0)
  for (const i of byArrival(workers)) {
    const [arrive, duration] = workers[i]
    let begin = arrive
    // Every slot is taken: wait for the one that frees first.
    if (busyUntil.size === k) begin = Math.max(arrive, busyUntil.pop())
    start[i] = begin
    busyUntil.push(begin + duration)
  }
  return start
}

function replay(k, workers, patient) {
  const n = workers.length
  const order = byArrival(workers)
  const start = new Array(n).fill(-1)
  const busyUntil = new Heap((a, b) => a < b)
  // Highest priority first, then earliest arrival, then lowest index.
  const waiting = new Heap((a, b) => {
    if (workers[a][2] !== workers[b][2]) return workers[a][2] > workers[b][2]
    if (workers[a][0] !== workers[b][0]) return workers[a][0] < workers[b][0]
    return a < b
  })
  let next = 0
  let now = n ? workers[order[0]][0] : 0
  while (next < n || waiting.size > 0) {
    while (busyUntil.size > 0 && busyUntil.peek() <= now) busyUntil.pop()
    while (next < n && workers[order[next]][0] <= now) {
      waiting.push(order[next])
      next += 1
    }
    while (waiting.size > 0 && busyUntil.size < k) {
      const i = waiting.pop()
      if (patient && workers[i][0] + workers[i][3] < now) continue // gave up
      start[i] = now
      busyUntil.push(now + workers[i][1])
    }
    // The next instant anything can change.
    let soonest = Infinity
    if (next < n) soonest = workers[order[next]][0]
    if (waiting.size > 0) soonest = Math.min(soonest, busyUntil.peek())
    if (soonest === Infinity) break
    now = soonest
  }
  return start
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number} k
 * @param {number[][]} workers
 * @return {number[]}
 */
var startTimesByPriority = function(k, workers) {
  return replay(k, workers, false)
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number} k
 * @param {number[][]} workers
 * @return {number[]}
 */
var startTimesWithTimeout = function(k, workers) {
  return replay(k, workers, true)
}
