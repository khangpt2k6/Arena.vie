// Count groups of edge-connected "1" cells, LeetCode 200. Every unvisited desk
// starts a new pod, and an explicit stack floods the rest of that pod. The
// stack is an array, not the call stack, so a pod of 11,000 desks is fine.

/**
 * @param {character[][]} grid
 * @return {number}
 */
var countPods = function(grid) {
  const rows = grid.length
  const cols = rows ? grid[0].length : 0
  const seen = Array.from({ length: rows }, () => new Uint8Array(cols))
  const steps = [[1, 0], [-1, 0], [0, 1], [0, -1]]
  let pods = 0
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (grid[r][c] !== '1' || seen[r][c]) continue
      pods += 1
      seen[r][c] = 1
      const stack = [[r, c]]
      while (stack.length) {
        const [y, x] = stack.pop()
        for (const [dy, dx] of steps) {
          const ny = y + dy
          const nx = x + dx
          if (ny < 0 || ny >= rows || nx < 0 || nx >= cols) continue
          if (seen[ny][nx] || grid[ny][nx] !== '1') continue
          seen[ny][nx] = 1
          stack.push([ny, nx])
        }
      }
    }
  }
  return pods
}
