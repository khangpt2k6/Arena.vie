// One monotonic stack, three questions. The stack holds the indices still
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
