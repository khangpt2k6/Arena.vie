# Count groups of edge-connected "1" cells, LeetCode 200. Every unvisited desk
# starts a new pod, and an explicit stack floods the rest of that pod. The
# stack is a list, not the call stack, so a pod of 11,000 desks is fine.


class Solution:
    def countPods(self, grid: List[List[str]]) -> int:
        rows = len(grid)
        cols = len(grid[0]) if rows else 0
        seen = [[False] * cols for _ in range(rows)]
        pods = 0
        for r in range(rows):
            for c in range(cols):
                if grid[r][c] == '1' and not seen[r][c]:
                    pods += 1
                    self._flood(grid, seen, r, c)
        return pods

    def _flood(self, grid, seen, r, c):
        """Mark every desk in the pod that holds (r, c)."""
        rows, cols = len(grid), len(grid[0])
        seen[r][c] = True
        stack = [(r, c)]
        while stack:
            y, x = stack.pop()
            for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                # Mark on push, so no cell is ever on the stack twice.
                if 0 <= ny < rows and 0 <= nx < cols and not seen[ny][nx] and grid[ny][nx] == '1':
                    seen[ny][nx] = True
                    stack.append((ny, nx))
