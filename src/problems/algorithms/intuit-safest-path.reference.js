// Two passes over the grid.
// 1. A multi-source BFS from every thief at once gives each cell its distance
//    to the nearest thief. Starting from all thieves together is what keeps it
//    O(n^2) instead of one BFS per thief.
// 2. The answer is the best bottleneck path: the path whose smallest distance
//    is as large as possible. Distances are at most 2n, so instead of a heap the
//    cells wait in one bucket per safeness value, and the search always takes a
//    cell from the highest non-empty bucket. A cell's value can only go down
//    along a path, so a bucket never receives a cell above the one being
//    drained. The first time the target comes out, its bucket is the answer.

/**
 * @param {number[][]} grid
 * @return {number}
 */
var maximumSafenessFactor = function(grid) {
  const n = grid.length
  const dist = new Int32Array(n * n).fill(-1)
  const queue = new Int32Array(n * n)
  let head = 0
  let tail = 0
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (grid[r][c] === 1) {
        dist[r * n + c] = 0
        queue[tail++] = r * n + c
      }
    }
  }
  const steps = [[1, 0], [-1, 0], [0, 1], [0, -1]]
  while (head < tail) {
    const cell = queue[head++]
    const r = Math.floor(cell / n)
    const c = cell % n
    for (const [dr, dc] of steps) {
      const nr = r + dr
      const nc = c + dc
      if (nr >= 0 && nr < n && nc >= 0 && nc < n && dist[nr * n + nc] === -1) {
        dist[nr * n + nc] = dist[cell] + 1
        queue[tail++] = nr * n + nc
      }
    }
  }

  const start = dist[0]
  const buckets = Array.from({ length: start + 1 }, () => [])
  buckets[start].push(0)
  const done = new Uint8Array(n * n)
  for (let level = start; level >= 0; level -= 1) {
    const bucket = buckets[level]
    while (bucket.length > 0) {
      const cell = bucket.pop()
      if (done[cell]) continue
      done[cell] = 1
      if (cell === n * n - 1) return level
      const r = Math.floor(cell / n)
      const c = cell % n
      for (const [dr, dc] of steps) {
        const nr = r + dr
        const nc = c + dc
        if (nr >= 0 && nr < n && nc >= 0 && nc < n && !done[nr * n + nc]) {
          buckets[Math.min(level, dist[nr * n + nc])].push(nr * n + nc)
        }
      }
    }
  }
  return 0
}
