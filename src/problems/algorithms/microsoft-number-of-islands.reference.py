# Islands four ways: count them, measure the biggest, keep the count while
# land is added one cell at a time, then count the different shapes. Levels
# 1, 2 and 4 flood fill with an explicit queue, so a grid that is all land
# cannot overflow the call stack. Level 3 never floods: union find merges
# islands as cells join them.
from collections import deque
from typing import List

STEPS = ((1, 0), (-1, 0), (0, 1), (0, -1))


def flood(grid, row, col, land, water):
    """Turn the island holding (row, col) into water and return its cells."""
    rows, cols = len(grid), len(grid[0])
    grid[row][col] = water
    queue = deque([(row, col)])
    cells = []
    while queue:
        r, c = queue.popleft()
        cells.append((r, c))
        for dr, dc in STEPS:
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == land:
                # Mark on the way in, not on the way out, or a cell joins
                # the queue once per neighbour that sees it.
                grid[nr][nc] = water
                queue.append((nr, nc))
    return cells


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def numIslands(self, grid: List[List[str]]) -> int:
        count = 0
        for row in range(len(grid)):
            for col in range(len(grid[0])):
                if grid[row][col] == "1":
                    flood(grid, row, col, "1", "0")
                    count += 1
        return count

    # ---- level 2 ----------------------------------------------------------
    def maxAreaOfIsland(self, grid: List[List[int]]) -> int:
        best = 0
        for row in range(len(grid)):
            for col in range(len(grid[0])):
                if grid[row][col] == 1:
                    best = max(best, len(flood(grid, row, col, 1, 0)))
        return best

    # ---- level 3 ----------------------------------------------------------
    def numIslands2(self, m: int, n: int, positions: List[List[int]]) -> List[int]:
        # parent[i] is -1 for water. A land cell points toward its island's
        # root, and a root points to itself.
        parent = [-1] * (m * n)

        def find(i):
            while parent[i] != i:
                parent[i] = parent[parent[i]]  # path halving
                i = parent[i]
            return i

        islands = 0
        answer = []
        for row, col in positions:
            cell = row * n + col
            if parent[cell] != -1:
                answer.append(islands)  # already land: nothing changes
                continue
            parent[cell] = cell
            islands += 1
            for dr, dc in STEPS:
                nr, nc = row + dr, col + dc
                if 0 <= nr < m and 0 <= nc < n and parent[nr * n + nc] != -1:
                    a, b = find(cell), find(nr * n + nc)
                    if a != b:
                        parent[a] = b
                        islands -= 1  # two islands just became one
            answer.append(islands)
        return answer

    # ---- level 4 ----------------------------------------------------------
    def numDistinctIslands(self, grid: List[List[int]]) -> int:
        # A shape is an island's cells measured from the first cell the scan
        # meets. Slid anywhere else, the copy is met first at the matching
        # cell and gives the same offsets. A turned or flipped copy does not.
        shapes = set()
        for row in range(len(grid)):
            for col in range(len(grid[0])):
                if grid[row][col] == 1:
                    cells = flood(grid, row, col, 1, 0)
                    shapes.add(frozenset((r - row, c - col) for r, c in cells))
        return len(shapes)
