// Two members of the longest increasing subsequence family: a weighted one
// with an O(n^2) DP, then the plain one at every prefix with patience sorting.

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[]} scores
 * @param {number[]} ages
 * @return {number}
 */
var bestTeamScore = function(scores, ages) {
  // Sorted by age, then score, a team is valid exactly when its scores
  // never go down: the best total of a non-decreasing subsequence.
  const players = scores.map((s, i) => [ages[i], s])
  players.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const best = new Array(players.length).fill(0)
  let answer = 0
  for (let i = 0; i < players.length; i++) {
    const score = players[i][1]
    best[i] = score
    for (let j = 0; j < i; j++) {
      if (players[j][1] <= score && best[j] + score > best[i]) best[i] = best[j] + score
    }
    answer = Math.max(answer, best[i])
  }
  return answer
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[]} obstacles
 * @return {number[]}
 */
var longestObstacleCourseAtEachPosition = function(obstacles) {
  // tails[k] is the smallest last height of a course of length k + 1.
  const tails = []
  const answer = []
  for (const h of obstacles) {
    // First index whose tail is strictly greater: equal heights may follow.
    let lo = 0
    let hi = tails.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (tails[mid] <= h) lo = mid + 1
      else hi = mid
    }
    if (lo === tails.length) tails.push(h)
    else tails[lo] = h
    answer.push(lo + 1)
  }
  return answer
}
