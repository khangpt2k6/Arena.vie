// The LRU cache from the first part of the round, once per use count.
// values maps key -> value and counts maps key -> how many times it was used.
// buckets maps a count to a Set of the keys with that count. A Set iterates in
// insertion order, so deleting a key and adding it again moves it to the back,
// and the first key is the least recently used one: an LRU list per count.
// low is the smallest count that has any key, so eviction takes the first key
// of buckets.get(low).
// get and put are O(1): a use moves one key from bucket c to bucket c + 1, and
// low only changes in two ways. It goes up by one when the key just moved was
// the last one at low, and it drops to 1 when a new key arrives.

/**
 * @param {number} capacity
 */
var LFUCache = function(capacity) {
  this.capacity = capacity
  this.values = new Map()
  this.counts = new Map()
  this.buckets = new Map()
  this.low = 0
}

LFUCache.prototype.touch = function(key) {
  const count = this.counts.get(key)
  const bucket = this.buckets.get(count)
  bucket.delete(key)
  if (bucket.size === 0) {
    this.buckets.delete(count)
    if (this.low === count) this.low = count + 1
  }
  this.counts.set(key, count + 1)
  if (!this.buckets.has(count + 1)) this.buckets.set(count + 1, new Set())
  this.buckets.get(count + 1).add(key)
}

/**
 * @param {number} key
 * @return {number}
 */
LFUCache.prototype.get = function(key) {
  if (!this.values.has(key)) return -1
  this.touch(key)
  return this.values.get(key)
}

/**
 * @param {number} key
 * @param {number} value
 * @return {void}
 */
LFUCache.prototype.put = function(key, value) {
  if (this.capacity <= 0) return
  if (this.values.has(key)) {
    this.values.set(key, value)
    this.touch(key)
    return
  }
  if (this.values.size >= this.capacity) {
    const bucket = this.buckets.get(this.low)
    const old = bucket.values().next().value
    bucket.delete(old)
    if (bucket.size === 0) this.buckets.delete(this.low)
    this.values.delete(old)
    this.counts.delete(old)
  }
  this.values.set(key, value)
  this.counts.set(key, 1)
  if (!this.buckets.has(1)) this.buckets.set(1, new Set())
  this.buckets.get(1).add(key)
  this.low = 1
}
