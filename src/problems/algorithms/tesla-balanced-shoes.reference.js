// Both levels walk the line once with a running balance: +1 for a left shoe,
// -1 for a right one. A stretch of shoes is balanced exactly when the balance
// is the same at both of its ends.

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} s
 * @return {number}
 */
var maxWorkers = function(s) {
  // Every shoe is handed out, so the pieces tile the whole line. Cutting each
  // time the balance comes back to zero gives the most pieces: a later cut
  // could only merge two of them.
  let balance = 0
  let workers = 0
  for (const shoe of s) {
    balance += shoe === 'L' ? 1 : -1
    if (balance === 0) workers += 1
  }
  return workers
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string} s
 * @return {number}
 */
var maxBalancedPieces = function(s) {
  // Shoes may be left over now. Greedy by earliest end: as soon as the balance
  // repeats a value seen since the last cut, a balanced piece just ended, so
  // take it and start over from here.
  let seen = new Set([0])
  let balance = 0
  let pieces = 0
  for (const shoe of s) {
    balance += shoe === 'L' ? 1 : -1
    if (seen.has(balance)) {
      pieces += 1
      seen = new Set([balance])
    } else {
      seen.add(balance)
    }
  }
  return pieces
}
