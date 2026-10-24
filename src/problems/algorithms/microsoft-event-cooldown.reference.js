// One timestamp per event type: the last time an event of that type was
// accepted. A rejected event changes nothing, so a type that keeps firing
// during its cooldown still gets through once the cooldown runs out. The
// global limit is a sliding window over accepted times, kept in a queue.

class EventCooldown {
  #default
  #cooldowns = new Map()
  #lastAccepted = new Map()
  // Level 2. null means no global limit has been set.
  #limit = null
  #window = 0
  // Accepted times inside the window. #head moves forward instead of
  // shift(), which is O(n) on a JavaScript array.
  #accepted = []
  #head = 0

  constructor(defaultCooldown) {
    this.#default = defaultCooldown
  }

  // ---- level 1 ----------------------------------------------------------
  setCooldown(type, cooldown) {
    this.#cooldowns.set(type, cooldown)
  }

  tryFire(type, time) {
    if (this.nextAllowed(type, time) !== time) return false
    this.#lastAccepted.set(type, time)
    if (this.#limit !== null) this.#accepted.push(time)
    return true
  }

  // ---- level 2 ----------------------------------------------------------
  setGlobalLimit(limit, window) {
    this.#limit = limit
    this.#window = window
  }

  // ---- level 3 ----------------------------------------------------------
  nextAllowed(type, time) {
    let earliest = time
    if (this.#lastAccepted.has(type)) {
      const cooldown = this.#cooldowns.has(type) ? this.#cooldowns.get(type) : this.#default
      earliest = Math.max(earliest, this.#lastAccepted.get(type) + cooldown)
    }
    if (this.#limit !== null) {
      // An accepted time t still counts at `time` while t > time - window.
      while (this.#head < this.#accepted.length && this.#accepted[this.#head] <= time - this.#window) {
        this.#head += 1
      }
      if (this.#accepted.length - this.#head >= this.#limit) {
        // A slot frees up once the limit-th newest event leaves the window.
        const blocking = this.#accepted[this.#accepted.length - this.#limit]
        earliest = Math.max(earliest, blocking + this.#window)
      }
    }
    return earliest
  }
}
