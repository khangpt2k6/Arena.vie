# Three questions about free space on a roof grid (0 free, 1 blocked).
# Level 1 answers "is this window empty?" in O(1) with a 2D prefix sum of
# blocked cells. Level 2 is the classic square DP: the largest free square
# ending at a cell is one more than the smallest of its three neighbours'.
# Level 3 treats each row as the floor of a histogram of free heights and
# finds the largest rectangle in each histogram with a stack.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def firstFit(self, grid: List[List[int]], height: int, width: int) -> List[int]:
        rows, cols = len(grid), len(grid[0])
        # blocked[r][c] = blocked cells in the rectangle above and left of (r, c)
        blocked = [[0] * (cols + 1) for _ in range(rows + 1)]
        for r in range(rows):
            run = 0
            for c in range(cols):
                run += grid[r][c]
                blocked[r + 1][c + 1] = blocked[r][c + 1] + run
        for r in range(rows - height + 1):
            for c in range(cols - width + 1):
                inside = (blocked[r + height][c + width] - blocked[r][c + width]
                          - blocked[r + height][c] + blocked[r][c])
                if inside == 0:
                    return [r, c]
        return [-1, -1]

    # ---- level 2 ----------------------------------------------------------
    def largestSquare(self, grid: List[List[int]]) -> int:
        cols = len(grid[0])
        best = 0
        above = [0] * (cols + 1)  # square sides for the row above, shifted by one
        for row in grid:
            here = [0] * (cols + 1)
            for c in range(cols):
                if row[c] == 0:
                    here[c + 1] = 1 + min(above[c], above[c + 1], here[c])
                    best = max(best, here[c + 1])
            above = here
        return best

    # ---- level 3 ----------------------------------------------------------
    def largestRectangle(self, grid: List[List[int]]) -> int:
        cols = len(grid[0])
        heights = [0] * cols
        best = 0
        for row in grid:
            for c in range(cols):
                heights[c] = heights[c] + 1 if row[c] == 0 else 0
            # Largest rectangle in the histogram: a stack of increasing bars.
            stack = []
            for c in range(cols + 1):
                h = heights[c] if c < cols else 0
                while stack and heights[stack[-1]] >= h:
                    top = stack.pop()
                    left = stack[-1] + 1 if stack else 0
                    best = max(best, heights[top] * (c - left))
                stack.append(c)
        return best
