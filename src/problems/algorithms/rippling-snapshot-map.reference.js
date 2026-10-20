// Each key keeps its own history: the snap ids it was written in, and the
// value it held at the end of each. snap() only moves a counter, so it never
// copies the map, and getAt is a binary search in one key's history.

// Values are never negative, so -1 can stand for "no value" in a history.
const MISSING = -1

/** Every value one key has had, at most one entry per snap id. */
class KeyHistory {
  #snapIds = [] // increasing
  #values = [] // parallel to #snapIds

  write(snapId, value) {
    // A second write before the same snap replaces the first one, so the
    // ids stay strictly increasing and the search below stays right.
    const last = this.#snapIds.length - 1
    if (last >= 0 && this.#snapIds[last] === snapId) {
      this.#values[last] = value
    } else {
      this.#snapIds.push(snapId)
      this.#values.push(value)
    }
  }

  latest() {
    return this.#values[this.#values.length - 1]
  }

  /** The value as of snapId: the last write made at or before it. */
  at(snapId) {
    // Find the first entry after snapId, then step back one.
    let low = 0
    let high = this.#snapIds.length
    while (low < high) {
      const mid = (low + high) >> 1
      if (this.#snapIds[mid] <= snapId) low = mid + 1
      else high = mid
    }
    return low > 0 ? this.#values[low - 1] : MISSING
  }
}

class SnapshotMap {
  #histories = new Map()
  // The id the next snap() returns. Every write made now belongs to it.
  #snapId = 0

  // ---- level 1 ----------------------------------------------------------
  put(key, value) {
    if (!this.#histories.has(key)) this.#histories.set(key, new KeyHistory())
    this.#histories.get(key).write(this.#snapId, value)
  }

  get(key) {
    const history = this.#histories.get(key)
    return history ? history.latest() : MISSING
  }

  snap() {
    this.#snapId += 1
    return this.#snapId - 1
  }

  getAt(key, snapId) {
    const history = this.#histories.get(key)
    return history ? history.at(snapId) : MISSING
  }

  // ---- level 2 ----------------------------------------------------------
  remove(key) {
    // A tombstone, not a deletion: older snapshots still need the history.
    if (this.get(key) === MISSING) return false
    this.#histories.get(key).write(this.#snapId, MISSING)
    return true
  }
}
