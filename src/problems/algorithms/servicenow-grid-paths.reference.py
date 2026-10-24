# Grid DP three ways, moving only right or down: the cheapest total cost,
# the number of routes around blocked tiles, and the cheapest route itself,
# rebuilt from a table of cost-to-finish.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def minPathSum(self, grid: List[List[int]]) -> int:
        # One row of the table is enough: row[j] holds the cheapest cost to
        # reach (i, j), from above (old row[j]) or from the left (row[j - 1]).
        n = len(grid[0])
        row = [0] * n
        for i, line in enumerate(grid):
            for j, cost in enumerate(line):
                if i == 0 and j == 0:
                    row[j] = cost
                elif i == 0:
                    row[j] = row[j - 1] + cost
                elif j == 0:
                    row[j] = row[j] + cost
                else:
                    row[j] = min(row[j], row[j - 1]) + cost
        return row[-1]

    # ---- level 2 ----------------------------------------------------------
    def uniquePathsWithObstacles(self, obstacleGrid: List[List[int]]) -> int:
        n = len(obstacleGrid[0])
        ways = [0] * n
        ways[0] = 1
        for line in obstacleGrid:
            for j, blocked in enumerate(line):
                if blocked:
                    ways[j] = 0
                elif j > 0:
                    ways[j] += ways[j - 1]
        return ways[-1]

    # ---- level 3 ----------------------------------------------------------
    def cheapestRoute(self, grid: List[List[int]]) -> str:
        # rest[i][j] = cheapest cost from (i, j) to the bottom right, both
        # ends included. Then walk from the top left, taking 'D' whenever
        # going down is still optimal, since 'D' sorts before 'R'.
        m, n = len(grid), len(grid[0])
        rest = [[0] * n for _ in range(m)]
        for i in range(m - 1, -1, -1):
            for j in range(n - 1, -1, -1):
                if i == m - 1 and j == n - 1:
                    best = 0
                elif i == m - 1:
                    best = rest[i][j + 1]
                elif j == n - 1:
                    best = rest[i + 1][j]
                else:
                    best = min(rest[i + 1][j], rest[i][j + 1])
                rest[i][j] = grid[i][j] + best
        moves = []
        i = j = 0
        while i < m - 1 or j < n - 1:
            if i < m - 1 and (j == n - 1 or rest[i + 1][j] <= rest[i][j + 1]):
                moves.append('D')
                i += 1
            else:
                moves.append('R')
                j += 1
        return ''.join(moves)
