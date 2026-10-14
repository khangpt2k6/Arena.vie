// One class across all three levels. The committed data is a plain Map, and
// every open transaction is a Map of only the keys it changed, kept on a
// stack with the innermost last. Nesting then costs nothing extra.

// Written into a transaction to say "this key is deleted here". A missing
// entry means "not touched here, ask the next one out", so a delete cannot
// just remove the entry.
const DELETED = Symbol('deleted')

/** String keys to string values, with nested transactions. */
class KeyValueStore {
  #data = new Map()
  #open = []

  // ---- level 1 ----------------------------------------------------------
  set(key, value) {
    this.#write(key, value)
  }

  get(key) {
    // The innermost transaction that touched the key has the last word.
    for (let at = this.#open.length - 1; at >= 0; at -= 1) {
      const changes = this.#open[at]
      if (changes.has(key)) {
        const found = changes.get(key)
        return found === DELETED ? null : found
      }
    }
    return this.#data.has(key) ? this.#data.get(key) : null
  }

  delete(key) {
    if (this.get(key) === null) return false
    this.#write(key, DELETED)
    return true
  }

  // ---- level 2 ----------------------------------------------------------
  begin() {
    this.#open.push(new Map())
  }

  commit() {
    if (this.#open.length === 0) return false
    const changes = this.#open.pop()
    if (this.#open.length > 0) {
      // Into the parent, tombstones included, so a delete stays a delete.
      const parent = this.#open[this.#open.length - 1]
      for (const [key, value] of changes) parent.set(key, value)
    } else {
      this.#apply(changes)
    }
    return true
  }

  rollback() {
    if (this.#open.length === 0) return false
    this.#open.pop()
    return true
  }

  #write(key, value) {
    if (this.#open.length > 0) {
      this.#open[this.#open.length - 1].set(key, value)
    } else {
      this.#apply(new Map([[key, value]]))
    }
  }

  /** Make changes permanent: values are stored, tombstones remove. */
  #apply(changes) {
    for (const [key, value] of changes) {
      if (value === DELETED) this.#data.delete(key)
      else this.#data.set(key, value)
    }
  }
}
