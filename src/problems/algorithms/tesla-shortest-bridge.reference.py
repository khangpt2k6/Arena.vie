# Grid search three ways. Level 1 flood fills one island and grows it one ring
# of water at a time until it touches the other island. Level 2 grows every
# island at once and remembers which island reached each water cell first.
# Level 3 is a shortest path where land costs 0 and water costs 1, so a deque
# (0-1 BFS) replaces the plain queue. Every fill is iterative: a recursive
# one runs out of stack on a 300 by 300 island.

STEPS = ((1, 0), (-1, 0), (0, 1), (0, -1))


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def shortestBridge(self, grid: List[List[int]]) -> int:
        rows, cols = len(grid), len(grid[0])
        first = next((r, c) for r in range(rows) for c in range(cols) if grid[r][c] == 1)
        seen = [[False] * cols for _ in range(rows)]
        seen[first[0]][first[1]] = True
        island, stack = [], [first]
        while stack:
            r, c = stack.pop()
            island.append((r, c))
            for dr, dc in STEPS:
                nr, nc = r + dr, c + dc
                if 0 <= nr < rows and 0 <= nc < cols and not seen[nr][nc] and grid[nr][nc] == 1:
                    seen[nr][nc] = True
                    stack.append((nr, nc))
        # Grow the island one ring of water at a time.
        frontier, flips = island, 0
        while frontier:
            ring = []
            for r, c in frontier:
                for dr, dc in STEPS:
                    nr, nc = r + dr, c + dc
                    if 0 <= nr < rows and 0 <= nc < cols and not seen[nr][nc]:
                        if grid[nr][nc] == 1:
                            return flips  # touched the other island
                        seen[nr][nc] = True
                        ring.append((nr, nc))
            frontier, flips = ring, flips + 1
        return -1

    # ---- level 2 ----------------------------------------------------------
    def shortestBridgeAny(self, grid: List[List[int]]) -> int:
        rows, cols = len(grid), len(grid[0])
        owner = [[-1] * cols for _ in range(rows)]  # island that reached the cell first
        dist = [[0] * cols for _ in range(rows)]  # water cells flipped to get here
        queue = deque()
        islands = 0
        for r in range(rows):
            for c in range(cols):
                if grid[r][c] == 1 and owner[r][c] == -1:
                    owner[r][c] = islands
                    stack = [(r, c)]
                    while stack:
                        cr, cc = stack.pop()
                        queue.append((cr, cc))
                        for dr, dc in STEPS:
                            nr, nc = cr + dr, cc + dc
                            if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 1 and owner[nr][nc] == -1:
                                owner[nr][nc] = islands
                                stack.append((nr, nc))
                    islands += 1
        best = rows * cols
        while queue:
            r, c = queue.popleft()
            for dr, dc in STEPS:
                nr, nc = r + dr, c + dc
                if not (0 <= nr < rows and 0 <= nc < cols):
                    continue
                if owner[nr][nc] == -1:
                    owner[nr][nc] = owner[r][c]
                    dist[nr][nc] = dist[r][c] + 1
                    queue.append((nr, nc))
                elif owner[nr][nc] != owner[r][c]:
                    # Two islands' search areas meet across this edge.
                    best = min(best, dist[r][c] + dist[nr][nc])
        return best

    # ---- level 3 ----------------------------------------------------------
    def minFlipsToGoal(self, grid: List[List[int]], start: List[int], goal: List[int]) -> int:
        rows, cols = len(grid), len(grid[0])
        inf = rows * cols + 1
        cost = [[inf] * cols for _ in range(rows)]
        cost[start[0]][start[1]] = 0
        queue = deque([(0, start[0], start[1])])
        while queue:
            d, r, c = queue.popleft()
            if d > cost[r][c]:
                continue  # a cheaper way here was found already
            if r == goal[0] and c == goal[1]:
                return d
            for dr, dc in STEPS:
                nr, nc = r + dr, c + dc
                if 0 <= nr < rows and 0 <= nc < cols:
                    step = 1 - grid[nr][nc]  # land is free, water costs a flip
                    if d + step < cost[nr][nc]:
                        cost[nr][nc] = d + step
                        if step == 0:
                            queue.appendleft((d, nr, nc))
                        else:
                            queue.append((d + 1, nr, nc))
        return cost[goal[0]][goal[1]]
