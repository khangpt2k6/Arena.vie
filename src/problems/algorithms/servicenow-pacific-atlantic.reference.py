# Search from the oceans, not from every cell. Water flows downhill or level,
# so walking it backwards climbs to neighbours at least as high. Two breadth
# first searches, one per ocean, and the answer is where both arrive. A queue
# instead of recursion, because a climb can be the whole grid long.
from collections import deque


class Solution:
    def pacificAtlantic(self, heights: List[List[int]]) -> List[List[int]]:
        m, n = len(heights), len(heights[0])

        def climb(starts):
            reached = [[False] * n for _ in range(m)]
            queue = deque()
            for r, c in starts:
                if not reached[r][c]:
                    reached[r][c] = True
                    queue.append((r, c))
            while queue:
                r, c = queue.popleft()
                for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                    if (
                        0 <= nr < m
                        and 0 <= nc < n
                        and not reached[nr][nc]
                        and heights[nr][nc] >= heights[r][c]
                    ):
                        reached[nr][nc] = True
                        queue.append((nr, nc))
            return reached

        pacific = climb([(0, c) for c in range(n)] + [(r, 0) for r in range(m)])
        atlantic = climb([(m - 1, c) for c in range(n)] + [(r, n - 1) for r in range(m)])
        return [[r, c] for r in range(m) for c in range(n) if pacific[r][c] and atlantic[r][c]]
