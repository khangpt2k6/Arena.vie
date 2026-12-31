# Grid DP three ways, moving only right or down: the cheapest total cost,
# the number of routes around blocked tiles, and the cheapest route itself,
# rebuilt from a table of cost-to-finish.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def minPathSum(self, grid: List[List[int]]) -> int:
        # One row of the table is enough: row[j] holds the cheapest cost to
        # reach (i, j), from above (old row[j]) or from the left (row[j - 1]).
        # The first row has only a left, and the first column only an above.
        row = list(accumulate(grid[0]))
        for line in grid[1:]:
            row[0] += line[0]
            for j in range(1, len(row)):
                row[j] = min(row[j], row[j - 1]) + line[j]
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
        # ends included, with infinity past the edges so they never win. Then
        # walk from the top left, taking 'D' whenever going down is still
        # optimal, since 'D' sorts before 'R'.
        m, n = len(grid), len(grid[0])
        rest = [[inf] * (n + 1) for _ in range(m + 1)]
        rest[m][n - 1] = 0  # nothing left to pay after the last tile
        for i in range(m - 1, -1, -1):
            for j in range(n - 1, -1, -1):
                rest[i][j] = grid[i][j] + min(rest[i + 1][j], rest[i][j + 1])
        moves = []
        i = j = 0
        while i < m - 1 or j < n - 1:
            if rest[i + 1][j] <= rest[i][j + 1]:
                moves.append('D')
                i += 1
            else:
                moves.append('R')
                j += 1
        return ''.join(moves)
