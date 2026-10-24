// The free space is a sorted list of free runs, (start, length), never two
// touching. Allocating walks the runs, not the blocks, so a disk with a few
// big holes costs a few steps however many blocks it has. Each file keeps the
// extents it owns, so freeing it never scans the disk either.

class BlockAllocator {
  #starts // free runs, increasing, never touching
  #lengths // parallel to #starts
  #files = new Map() // fileId -> its extents
  #free

  constructor(n) {
    this.#starts = [0]
    this.#lengths = [n]
    this.#free = n
  }

  /** Take count blocks off the front of free run index, return the start. */
  #take(index, count) {
    const start = this.#starts[index]
    if (count === this.#lengths[index]) {
      this.#starts.splice(index, 1)
      this.#lengths.splice(index, 1)
    } else {
      this.#starts[index] += count
      this.#lengths[index] -= count
    }
    this.#free -= count
    return start
  }

  /** Give a run back, merged with the free runs that touch it. */
  #release(start, length) {
    // The first run that starts after this one.
    let index = 0
    let high = this.#starts.length
    while (index < high) {
      const mid = (index + high) >> 1
      if (this.#starts[mid] < start) index = mid + 1
      else high = mid
    }
    const end = start + length
    if (index < this.#starts.length && this.#starts[index] === end) {
      // Touches the run after it: absorb that run.
      length += this.#lengths[index]
      this.#starts.splice(index, 1)
      this.#lengths.splice(index, 1)
    }
    if (index > 0 && this.#starts[index - 1] + this.#lengths[index - 1] === start) {
      // Touches the run before it: grow that run instead of adding one.
      this.#lengths[index - 1] += length
    } else {
      this.#starts.splice(index, 0, start)
      this.#lengths.splice(index, 0, length)
    }
    this.#free += end - start
  }

  #record(fileId, extents) {
    if (!this.#files.has(fileId)) this.#files.set(fileId, [])
    this.#files.get(fileId).push(...extents)
  }

  // ---- level 1 ----------------------------------------------------------
  allocate(size, fileId) {
    // First fit: the leftmost run long enough.
    for (let index = 0; index < this.#lengths.length; index++) {
      if (this.#lengths[index] >= size) {
        const start = this.#take(index, size)
        this.#record(fileId, [[start, size]])
        return start
      }
    }
    return -1
  }

  free(fileId) {
    const extents = this.#files.get(fileId) ?? []
    this.#files.delete(fileId)
    let total = 0
    for (const [start, length] of extents) {
      this.#release(start, length)
      total += length
    }
    return total
  }

  // ---- level 2 ----------------------------------------------------------
  freeBlocks() {
    return this.#free
  }

  largestFreeRun() {
    let largest = 0
    for (const length of this.#lengths) largest = Math.max(largest, length)
    return largest
  }

  // ---- level 3 ----------------------------------------------------------
  allocateExtents(size, fileId) {
    // All or nothing: check the total before touching any run.
    if (size > this.#free) return []
    const taken = []
    while (size > 0) {
      const count = Math.min(size, this.#lengths[0])
      taken.push([this.#take(0, count), count])
      size -= count
    }
    this.#record(fileId, taken.map(([start, length]) => [start, length]))
    return taken
  }
}
