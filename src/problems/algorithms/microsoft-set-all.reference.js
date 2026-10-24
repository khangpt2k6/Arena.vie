// setAll never touches the keys. It records one value and the moment it was
// written, and every key remembers the moment of its own last set. A get
// compares the two moments: the newer write wins.
//
// addAll works the same way with a running total. A set stores its value
// minus the total so far, and a get adds the total back, so every add made
// after the set lands on the key without visiting it.

const MISSING = -1

class SetAllMap {
  // key -> [value minus the add total at the time, version of the set]
  #entries = new Map()
  #version = 0 // goes up on every set and setAll
  #allValue = 0 // the last setAll value, minus the add total then
  #allVersion = -1 // -1: no setAll yet
  #added = 0 // every addAll delta so far

  #tick() {
    this.#version += 1
    return this.#version
  }

  // ---- level 1 ----------------------------------------------------------
  set(key, value) {
    this.#entries.set(key, [value - this.#added, this.#tick()])
  }

  get(key) {
    const entry = this.#entries.get(key)
    if (entry === undefined) return MISSING
    const [stored, version] = entry
    // A setAll that came after this key's set wins.
    const value = version < this.#allVersion ? this.#allValue : stored
    return value + this.#added
  }

  setAll(value) {
    this.#allValue = value - this.#added
    this.#allVersion = this.#tick()
  }

  // ---- level 2 ----------------------------------------------------------
  addAll(delta) {
    this.#added += delta
  }

  remove(key) {
    return this.#entries.delete(key)
  }
}
