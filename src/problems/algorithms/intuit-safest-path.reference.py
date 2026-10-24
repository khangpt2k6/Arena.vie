# Two passes over the grid.
# 1. A multi-source BFS from every thief at once gives each cell its distance
#    to the nearest thief. Starting from all thieves together is what keeps it
#    O(n^2) instead of one BFS per thief.
# 2. The answer is the best bottleneck path: the path whose smallest distance
#    is as large as possible. Distances are at most 2n, so instead of a heap the
#    cells wait in one bucket per safeness value, and the search always takes a
#    cell from the highest non-empty bucket. A cell's value can only go down
#    along a path, so a bucket never receives a cell above the one being
#    drained. The first time the target comes out, its bucket is the answer.


class Solution:
    def maximumSafenessFactor(self, grid: List[List[int]]) -> int:
        n = len(grid)
        dist = [[-1] * n for _ in range(n)]
        queue = deque()
        for r in range(n):
            for c in range(n):
                if grid[r][c] == 1:
                    dist[r][c] = 0
                    queue.append((r, c))
        steps = ((1, 0), (-1, 0), (0, 1), (0, -1))
        while queue:
            r, c = queue.popleft()
            for dr, dc in steps:
                nr, nc = r + dr, c + dc
                if 0 <= nr < n and 0 <= nc < n and dist[nr][nc] == -1:
                    dist[nr][nc] = dist[r][c] + 1
                    queue.append((nr, nc))

        start = dist[0][0]
        buckets = [[] for _ in range(start + 1)]
        buckets[start].append((0, 0))
        done = [[False] * n for _ in range(n)]
        for level in range(start, -1, -1):
            bucket = buckets[level]
            while bucket:
                r, c = bucket.pop()
                if done[r][c]:
                    continue
                done[r][c] = True
                if r == n - 1 and c == n - 1:
                    return level
                for dr, dc in steps:
                    nr, nc = r + dr, c + dc
                    if 0 <= nr < n and 0 <= nc < n and not done[nr][nc]:
                        buckets[min(level, dist[nr][nc])].append((nr, nc))
        return 0
