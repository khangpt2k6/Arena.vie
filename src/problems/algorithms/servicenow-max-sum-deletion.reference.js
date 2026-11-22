// Level 1 is Kadane's scan: the best run ending at each index either extends
// the best run ending one step back or starts over. Level 2 carries a second
// total next to it, the best run ending here that has used its one deletion.

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[]} arr
 * @return {number}
 */
var maxSubArray = function(arr) {
  let best = arr[0]
  let ending = arr[0]
  for (let i = 1; i < arr.length; i++) {
    ending = Math.max(arr[i], ending + arr[i])
    best = Math.max(best, ending)
  }
  return best
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[]} arr
 * @return {number}
 */
var maximumSum = function(arr) {
  // kept: best run ending here, nothing deleted.
  // dropped: best run ending here, one element deleted. Its first value, 0,
  // is "arr[0] deleted", which leaves nothing, so it is not compared with
  // best until a later element has joined it.
  let kept = arr[0]
  let best = arr[0]
  let dropped = 0
  for (let i = 1; i < arr.length; i++) {
    // Read kept before it moves: deleting arr[i] leaves the run before it.
    dropped = Math.max(dropped + arr[i], kept)
    kept = Math.max(kept + arr[i], arr[i])
    best = Math.max(best, kept, dropped)
  }
  return best
}
