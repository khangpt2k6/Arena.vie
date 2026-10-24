# Longest strictly rising route in a grid. A rising route can never come back
# to a cell, so the grid is a DAG. Visiting cells from the highest value down
# means every higher neighbour is finished before a cell needs it: the same
# answer as a memoised DFS, with no recursion to run out of.

DIRS = ((-1, 0), (0, -1), (0, 1), (1, 0))


def _longest_from(matrix):
    # longest[r][c] = cells in the longest rising route that starts at (r, c).
    rows, cols = len(matrix), len(matrix[0])
    longest = [[1] * cols for _ in range(rows)]
    cells = sorted(((matrix[r][c], r, c) for r in range(rows) for c in range(cols)), reverse=True)
    for value, r, c in cells:
        for dr, dc in DIRS:
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols and matrix[nr][nc] > value:
                if longest[nr][nc] + 1 > longest[r][c]:
                    longest[r][c] = longest[nr][nc] + 1
    return longest


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def longestIncreasingPath(self, matrix: List[List[int]]) -> int:
        return max(max(row) for row in _longest_from(matrix))

    # ---- level 2 ----------------------------------------------------------
    def longestIncreasingRoute(self, matrix: List[List[int]]) -> List[List[int]]:
        # Start at the first cell, row by row, that begins a longest route.
        # Then always step to the first neighbour, by (row, col), that is
        # higher and still has one fewer cell to go. Each choice is forced by
        # the tie rule, because two routes that differ first at step i are
        # ordered by their cells at step i.
        rows, cols = len(matrix), len(matrix[0])
        longest = _longest_from(matrix)
        best = max(max(row) for row in longest)
        r, c = next((r, c) for r in range(rows) for c in range(cols) if longest[r][c] == best)
        route = [[r, c]]
        while longest[r][c] > 1:
            # DIRS lists up, left, right, down: the neighbours in (row, col) order.
            for dr, dc in DIRS:
                nr, nc = r + dr, c + dc
                if (0 <= nr < rows and 0 <= nc < cols and matrix[nr][nc] > matrix[r][c]
                        and longest[nr][nc] == longest[r][c] - 1):
                    r, c = nr, nc
                    break
            route.append([r, c])
        return route
