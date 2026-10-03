// Levels 1 and 2 are plain functions over a text you already have. Level 3
// has to remember what it read between calls, so it is a design class.

/**
 * Every length-k window of text, counted, in first occurrence order.
 *
 * A Map keeps insertion order, and windows are inserted in the order they
 * first start, so the Map itself carries the tie-break.
 */
function windowCounts(text, k) {
  const counts = new Map()
  for (let start = 0; start + k <= text.length; start += 1) {
    const window = text.slice(start, start + k)
    counts.set(window, (counts.get(window) ?? 0) + 1)
  }
  return counts
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} text
 * @param {number} k
 * @return {string}
 */
var mostFrequent = function(text, k) {
  let best = ''
  let bestCount = 0
  // Only a strictly higher count takes over, so the earliest first
  // occurrence keeps a tie.
  for (const [window, count] of windowCounts(text, k)) {
    if (count > bestCount) {
      best = window
      bestCount = count
    }
  }
  return best
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string} text
 * @param {number} k
 * @param {number} n
 * @return {string[]}
 */
var topFrequent = function(text, k, n) {
  const counts = windowCounts(text, k)
  // Array sort is stable, so sorting on the count alone keeps equal counts
  // in first occurrence order.
  return [...counts.keys()].sort((a, b) => counts.get(b) - counts.get(a)).slice(0, n)
}

// ---- level 3 ----------------------------------------------------------
/**
 * Every length-k window read so far, counted, for one value of k.
 *
 * It remembers where it stopped reading, so a later query only reads the
 * windows that start after that point. The leader is kept up to date as
 * counts change, which works because counts only ever go up.
 */
class WindowIndex {
  #k
  #counts = new Map() // window -> count, in first occurrence order
  #first = new Map() // window -> start of its first occurrence
  #nextStart = 0
  #leader = ''

  constructor(k) {
    this.#k = k
  }

  /** Count every window that starts at or after the last stop. */
  catchUp(chars) {
    const lastStart = chars.length - this.#k
    if (lastStart < this.#nextStart) return
    const segment = chars.slice(this.#nextStart).join('')
    for (let offset = 0; offset <= lastStart - this.#nextStart; offset += 1) {
      this.#count(segment.slice(offset, offset + this.#k), this.#nextStart + offset)
    }
    this.#nextStart = lastStart + 1
  }

  #count(window, start) {
    if (!this.#counts.has(window)) {
      this.#counts.set(window, 0)
      this.#first.set(window, start)
    }
    this.#counts.set(window, this.#counts.get(window) + 1)
    if (this.#beatsLeader(window)) this.#leader = window
  }

  #beatsLeader(window) {
    if (!this.#leader) return true
    const mine = this.#counts.get(window)
    const theirs = this.#counts.get(this.#leader)
    return mine > theirs || (mine === theirs && this.#first.get(window) < this.#first.get(this.#leader))
  }

  leader() {
    return this.#leader
  }

  top(n) {
    const ranked = [...this.#counts.keys()].sort((a, b) => this.#counts.get(b) - this.#counts.get(a))
    return ranked.slice(0, n)
  }
}

/** The same questions over a text that keeps growing. */
class SubstringStream {
  #chars
  #indexes = new Map()

  constructor(text) {
    this.#chars = [...text]
  }

  add(chunk) {
    for (const ch of chunk) this.#chars.push(ch)
    return this.#chars.length
  }

  leader(k) {
    return this.#index(k).leader()
  }

  ranking(k, n) {
    return this.#index(k).top(n)
  }

  /** The index for k, brought up to date with everything read so far. */
  #index(k) {
    if (!this.#indexes.has(k)) this.#indexes.set(k, new WindowIndex(k))
    const index = this.#indexes.get(k)
    index.catchUp(this.#chars)
    return index
  }
}
