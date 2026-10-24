// A hash map from token to its expiry time answers renew in O(1). Counting is
// the part to get right: walking the map on every count is O(n) per call. A
// min heap of [expiry, token] lets each call drop exactly the tokens that have
// died since the last call, so the map only ever holds live tokens and the
// count is its size. A renew pushes a fresh heap entry and leaves the old one
// behind; when the old one surfaces, its time no longer matches the map, so it
// is skipped. That also covers level 2, where tokens have their own lifetime
// and expire out of the order they were made in.

class MinHeap {
  constructor() {
    this.items = []
  }

  get size() {
    return this.items.length
  }

  peek() {
    return this.items[0]
  }

  push(entry) {
    const items = this.items
    items.push(entry)
    let i = items.length - 1
    while (i > 0) {
      const parent = (i - 1) >> 1
      if (items[parent][0] <= items[i][0]) break
      const swap = items[parent]
      items[parent] = items[i]
      items[i] = swap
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
        if (left < items.length && items[left][0] < items[smallest][0]) smallest = left
        if (right < items.length && items[right][0] < items[smallest][0]) smallest = right
        if (smallest === i) break
        const swap = items[smallest]
        items[smallest] = items[i]
        items[i] = swap
        i = smallest
      }
    }
    return top
  }
}

/**
 * @param {number} timeToLive
 */
var AuthenticationManager = function(timeToLive) {
  this.defaultTtl = timeToLive
  this.expiresAt = new Map() // live token -> expiry time
  this.lifetime = new Map() // live token -> its own time to live
  this.deadlines = new MinHeap() // [expiry, token], may hold stale entries
}

AuthenticationManager.prototype.expire = function(now) {
  // A token is gone at its expiry time, before anything else happens then.
  while (this.deadlines.size > 0 && this.deadlines.peek()[0] <= now) {
    const [when, token] = this.deadlines.pop()
    if (this.expiresAt.get(token) === when) {
      this.expiresAt.delete(token)
      this.lifetime.delete(token)
    }
  }
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} tokenId
 * @param {number} currentTime
 * @return {void}
 */
AuthenticationManager.prototype.generate = function(tokenId, currentTime) {
  this.generateWithTtl(tokenId, currentTime, this.defaultTtl)
}

/**
 * @param {string} tokenId
 * @param {number} currentTime
 * @return {void}
 */
AuthenticationManager.prototype.renew = function(tokenId, currentTime) {
  this.expire(currentTime)
  if (!this.expiresAt.has(tokenId)) return
  const when = currentTime + this.lifetime.get(tokenId)
  this.expiresAt.set(tokenId, when)
  this.deadlines.push([when, tokenId])
}

/**
 * @param {number} currentTime
 * @return {number}
 */
AuthenticationManager.prototype.countUnexpiredTokens = function(currentTime) {
  this.expire(currentTime)
  return this.expiresAt.size
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string} tokenId
 * @param {number} currentTime
 * @param {number} ttl
 * @return {void}
 */
AuthenticationManager.prototype.generateWithTtl = function(tokenId, currentTime, ttl) {
  this.expire(currentTime)
  const when = currentTime + ttl
  this.expiresAt.set(tokenId, when)
  this.lifetime.set(tokenId, ttl)
  this.deadlines.push([when, tokenId])
}
