// Level 1 counts once and walks the counts from the top down, so it never
// sorts all n numbers. The stream keeps its leader current on every add:
// counts only go up by one, so only the word just added can take the lead.

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[]} nums
 * @param {number} k
 * @return {number[]}
 */
var topKFrequent = function(nums, k) {
  const counts = new Map()
  for (const value of nums) counts.set(value, (counts.get(value) ?? 0) + 1)
  // buckets[c] holds every value seen exactly c times.
  const buckets = Array.from({ length: nums.length + 1 }, () => [])
  for (const [value, count] of counts) buckets[count].push(value)
  const result = []
  for (let count = nums.length; count > 0; count--) {
    // Equal counts go smallest value first.
    for (const value of buckets[count].sort((a, b) => a - b)) {
      result.push(value)
      if (result.length === k) return result
    }
  }
  return result
}

var WordStream = function() {
  this.counts = new Map()
  // "" while the stream is empty. Words are never empty, so it is free.
  this.best = ''
}

/** True when a ranks above b: more often, or as often and smaller. */
WordStream.prototype.ahead = function(a, b) {
  if (b === '') return true
  const countA = this.counts.get(a)
  const countB = this.counts.get(b)
  return countA > countB || (countA === countB && a < b)
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string} word
 * @return {number}
 */
WordStream.prototype.add = function(word) {
  const count = (this.counts.get(word) ?? 0) + 1
  this.counts.set(word, count)
  // Every other count stayed put, so the leader can only change to word.
  if (this.ahead(word, this.best)) this.best = word
  return count
}

/**
 * @return {string}
 */
WordStream.prototype.leader = function() {
  return this.best
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number} k
 * @return {string[]}
 */
WordStream.prototype.topK = function(k) {
  // JavaScript has no heap, so sort the distinct words: O(d log d).
  const words = [...this.counts.keys()]
  words.sort((a, b) => this.counts.get(b) - this.counts.get(a) || (a < b ? -1 : a > b ? 1 : 0))
  return words.slice(0, k)
}
