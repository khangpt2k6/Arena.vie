// Conversations arrive with strictly increasing timestamps and every query
// time is at least the last time seen, so the oldest active conversation is
// always the first to expire. An array with a head index works as a queue,
// a running sum gives the average in O(1), and a count per score (there are
// only five) gives an update in O(1) and a percentile in O(5).

/**
 * @param {number} windowSize
 */
var CSATTracker = function(windowSize) {
  this.window = windowSize
  this.queue = [] // [timestamp, id], oldest first
  this.head = 0 // queue[head] is the oldest conversation still active
  this.score = new Map() // active conversations only
  this.sum = 0
  this.counts = [0, 0, 0, 0, 0, 0] // counts[s] = active conversations scored s
}

CSATTracker.prototype.advance = function(now) {
  // Time never goes back, so whatever expires now stays expired.
  while (this.head < this.queue.length && now - this.queue[this.head][0] > this.window) {
    const id = this.queue[this.head][1]
    this.head += 1
    const score = this.score.get(id)
    this.score.delete(id)
    this.sum -= score
    this.counts[score] -= 1
  }
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} conversationId
 * @param {number} score
 * @param {number} timestamp
 * @return {void}
 */
CSATTracker.prototype.record = function(conversationId, score, timestamp) {
  this.advance(timestamp)
  this.queue.push([timestamp, conversationId])
  this.score.set(conversationId, score)
  this.sum += score
  this.counts[score] += 1
}

/**
 * @param {number} currentTime
 * @return {number}
 */
CSATTracker.prototype.getAverage = function(currentTime) {
  this.advance(currentTime)
  if (this.score.size === 0) return 0
  return this.sum / this.score.size
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string} conversationId
 * @param {number} score
 * @return {void}
 */
CSATTracker.prototype.update = function(conversationId, score) {
  // The map only holds conversations still active at the latest time, so an
  // expired or unknown id is simply not there.
  if (!this.score.has(conversationId)) return
  const old = this.score.get(conversationId)
  this.score.set(conversationId, score)
  this.sum += score - old
  this.counts[old] -= 1
  this.counts[score] += 1
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number} currentTime
 * @param {number} p
 * @return {number}
 */
CSATTracker.prototype.getPercentile = function(currentTime, p) {
  this.advance(currentTime)
  const n = this.score.size
  if (n === 0) return -1
  // Nearest rank: the smallest rank r with r / n >= p / 100. Integer math,
  // because Math.ceil(p / 100 * n) is 8 for p = 7, n = 100.
  const rank = Math.floor((p * n + 99) / 100)
  let seen = 0
  for (let s = 1; s <= 5; s += 1) {
    seen += this.counts[s]
    if (seen >= rank) return s
  }
  return 5
}
