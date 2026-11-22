// One monotonic stack, four questions. The stack holds the indices still
// waiting for a higher reading, and their readings never increase from the
// bottom to the top, so each new reading settles a run of them at once.

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[]} readings
 * @return {number[]}
 */
var nextGreater = function(readings) {
  const answer = new Array(readings.length).fill(-1)
  const waiting = []
  for (let i = 0; i < readings.length; i++) {
    const value = readings[i]
    while (waiting.length && readings[waiting[waiting.length - 1]] < value) {
      answer[waiting.pop()] = value
    }
    waiting.push(i)
  }
  return answer
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[]} readings
 * @return {number[]}
 */
var waitTime = function(readings) {
  // Same stack. Store the distance instead of the value.
  const answer = new Array(readings.length).fill(0)
  const waiting = []
  for (let i = 0; i < readings.length; i++) {
    const value = readings[i]
    while (waiting.length && readings[waiting[waiting.length - 1]] < value) {
      const j = waiting.pop()
      answer[j] = i - j
    }
    waiting.push(i)
  }
  return answer
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number[]} readings
 * @return {number[]}
 */
var nextGreaterCircular = function(readings) {
  // Walk the day twice. The second lap only settles indices left over from
  // the first, so nothing is pushed twice and it stays O(n).
  const n = readings.length
  const answer = new Array(n).fill(-1)
  const waiting = []
  for (let i = 0; i < 2 * n; i++) {
    const value = readings[i % n]
    while (waiting.length && readings[waiting[waiting.length - 1]] < value) {
      answer[waiting.pop()] = value
    }
    if (i < n) waiting.push(i)
  }
  return answer
}

// ---- level 4 ----------------------------------------------------------
/**
 * @param {number[]} heights
 * @return {number[]}
 */
var canSeePersonsCount = function(heights) {
  // The same waiting stack, now of people. Everyone shorter than the newcomer
  // sees them, and is then hidden behind them for good, so they are popped.
  // The first taller person left sees the newcomer too.
  const answer = new Array(heights.length).fill(0)
  const waiting = []
  for (let i = 0; i < heights.length; i++) {
    while (waiting.length && heights[waiting[waiting.length - 1]] < heights[i]) {
      answer[waiting.pop()] += 1
    }
    if (waiting.length) answer[waiting[waiting.length - 1]] += 1
    waiting.push(i)
  }
  return answer
}
