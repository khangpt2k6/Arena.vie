// Search from the oceans, not from every cell. Water flows downhill or level,
// so walking it backwards climbs to neighbours at least as high. Two breadth
// first searches, one per ocean, and the answer is where both arrive. A queue
// instead of recursion, because a climb can be the whole grid long.

/**
 * @param {number[][]} heights
 * @return {number[][]}
 */
var pacificAtlantic = function(heights) {
  const m = heights.length
  const n = heights[0].length

  const climb = (starts) => {
    const reached = Array.from({ length: m }, () => new Array(n).fill(false))
    const queue = []
    for (const [r, c] of starts) {
      if (!reached[r][c]) {
        reached[r][c] = true
        queue.push([r, c])
      }
    }
    for (let head = 0; head < queue.length; head++) {
      const [r, c] = queue[head]
      for (const [nr, nc] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
        if (nr >= 0 && nr < m && nc >= 0 && nc < n && !reached[nr][nc] && heights[nr][nc] >= heights[r][c]) {
          reached[nr][nc] = true
          queue.push([nr, nc])
        }
      }
    }
    return reached
  }

  const pacificStarts = []
  const atlanticStarts = []
  for (let c = 0; c < n; c++) {
    pacificStarts.push([0, c])
    atlanticStarts.push([m - 1, c])
  }
  for (let r = 0; r < m; r++) {
    pacificStarts.push([r, 0])
    atlanticStarts.push([r, n - 1])
  }
  const pacific = climb(pacificStarts)
  const atlantic = climb(atlanticStarts)
  const both = []
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) {
      if (pacific[r][c] && atlantic[r][c]) both.push([r, c])
    }
  }
  return both
}
