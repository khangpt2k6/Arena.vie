// A Map keeps keys in insertion order, so deleting and setting a key moves it
// to the most recently used end, and the first key is the one to evict. Both
// are O(1). Deadlines sit in a min-heap, and every call first drops the
// entries whose time is up, so an expired entry never takes space and is
// never the one evicted.

const MISSING = -1

/** A binary min-heap of [deadline, key] pairs, ordered by deadline. */
class DeadlineHeap {
  #items = []

  get size() {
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
      if (items[parent][0] <= items[child][0]) break
      ;[items[parent], items[child]] = [items[child], items[parent]]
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
        const left = 2 * parent + 1
        const right = left + 1
        let smallest = parent
        if (left < items.length && items[left][0] < items[smallest][0]) smallest = left
        if (right < items.length && items[right][0] < items[smallest][0]) smallest = right
        if (smallest === parent) break
        ;[items[parent], items[smallest]] = [items[smallest], items[parent]]
        parent = smallest
      }
    }
    return top
  }
}

class LRUCache {
  #capacity
  #entries = new Map() // least recently used first
  #now = 0
  #deadline = new Map() // only keys put with a TTL
  #heap = new DeadlineHeap() // may hold stale entries
  #hits = 0
  #misses = 0
  #evictions = 0
  #expirations = 0

  constructor(capacity) {
    this.#capacity = capacity
  }

  #expire() {
    // A heap entry is stale when the key was put again since: its deadline
    // moved, or a plain put cleared it. Skip those.
    while (this.#heap.size > 0 && this.#heap.peek()[0] <= this.#now) {
      const [deadline, key] = this.#heap.pop()
      if (this.#deadline.get(key) === deadline) {
        this.#deadline.delete(key)
        this.#entries.delete(key)
        this.#expirations += 1
      }
    }
  }

  #store(key, value) {
    if (this.#entries.has(key)) {
      this.#entries.delete(key)
    } else if (this.#entries.size === this.#capacity) {
      const evicted = this.#entries.keys().next().value
      this.#entries.delete(evicted)
      this.#deadline.delete(evicted)
      this.#evictions += 1
    }
    this.#entries.set(key, value)
  }

  // ---- level 1 ----------------------------------------------------------
  get(key) {
    this.#expire()
    if (!this.#entries.has(key)) {
      this.#misses += 1
      return MISSING
    }
    this.#hits += 1
    const value = this.#entries.get(key)
    this.#entries.delete(key)
    this.#entries.set(key, value)
    return value
  }

  put(key, value) {
    this.#expire()
    this.#store(key, value)
    this.#deadline.delete(key) // a plain put never expires
  }

  // ---- level 2 ----------------------------------------------------------
  advance(seconds) {
    this.#now += seconds
    this.#expire()
  }

  putWithTtl(key, value, ttl) {
    this.#expire()
    this.#store(key, value)
    const deadline = this.#now + ttl
    this.#deadline.set(key, deadline)
    this.#heap.push([deadline, key])
  }

  // ---- level 3 ----------------------------------------------------------
  stats() {
    this.#expire()
    return [this.#hits, this.#misses, this.#evictions, this.#expirations]
  }

  resize(capacity) {
    this.#expire()
    this.#capacity = capacity
    let evicted = 0
    while (this.#entries.size > capacity) {
      const key = this.#entries.keys().next().value
      this.#entries.delete(key)
      this.#deadline.delete(key)
      evicted += 1
    }
    this.#evictions += evicted
    return evicted
  }
}
