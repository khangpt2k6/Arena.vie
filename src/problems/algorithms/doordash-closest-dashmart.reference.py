# Closest DashMart three ways. Every level is one breadth first search that
# starts from all the DashMarts at once, so the cost is O(rows * cols) for the
# whole city no matter how many locations are asked about.

DIRS = ((1, 0), (-1, 0), (0, 1), (0, -1))


def _distances(city):
    # dist[r][c] = steps from (r, c) to its closest DashMart, -1 if none.
    rows, cols = len(city), len(city[0])
    dist = [[-1] * cols for _ in range(rows)]
    queue = deque()
    for r in range(rows):
        for c in range(cols):
            if city[r][c] == "D":
                dist[r][c] = 0
                queue.append((r, c))
    while queue:
        r, c = queue.popleft()
        for dr, dc in DIRS:
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols and city[nr][nc] != "X" and dist[nr][nc] == -1:
                dist[nr][nc] = dist[r][c] + 1
                queue.append((nr, nc))
    return dist


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def closestDashMart(self, city: List[List[str]], locations: List[List[int]]) -> List[int]:
        dist = _distances(city)
        rows, cols = len(city), len(city[0])
        answer = []
        for r, c in locations:
            # Off the map or on a blocked road: no answer.
            if 0 <= r < rows and 0 <= c < cols and city[r][c] != "X":
                answer.append(dist[r][c])
            else:
                answer.append(-1)
        return answer

    # ---- level 2 ----------------------------------------------------------
    def closestDashMartAnywhere(self, city: List[List[str]], locations: List[List[int]]) -> List[int]:
        # A blocked start may step onto an open neighbour once. Its distance
        # is one more than the best open neighbour's. Other blocked cells stay
        # blocked, so nothing else about the search changes.
        dist = _distances(city)
        rows, cols = len(city), len(city[0])
        answer = []
        for r, c in locations:
            if not (0 <= r < rows and 0 <= c < cols):
                answer.append(-1)
            elif city[r][c] != "X":
                answer.append(dist[r][c])
            else:
                best = -1
                for dr, dc in DIRS:
                    nr, nc = r + dr, c + dc
                    if 0 <= nr < rows and 0 <= nc < cols and dist[nr][nc] >= 0 and city[nr][nc] != "X":
                        if best == -1 or dist[nr][nc] + 1 < best:
                            best = dist[nr][nc] + 1
                answer.append(best)
        return answer

    # ---- level 3 ----------------------------------------------------------
    def busiestDashMart(self, city: List[List[str]]) -> List[int]:
        # The same search, carrying which DashMart each cell is closest to.
        # A cell reached at the same distance from two different owners is a
        # tie, and a tie spreads: anything reached through it is tied as well.
        rows, cols = len(city), len(city[0])
        dist = [[-1] * cols for _ in range(rows)]
        owner = [[-1] * cols for _ in range(rows)]  # index of the DashMart, -2 for a tie
        marts = []
        queue = deque()
        for r in range(rows):
            for c in range(cols):
                if city[r][c] == "D":
                    dist[r][c] = 0
                    owner[r][c] = len(marts)
                    marts.append([r, c])
                    queue.append((r, c))
        while queue:
            r, c = queue.popleft()
            for dr, dc in DIRS:
                nr, nc = r + dr, c + dc
                if not (0 <= nr < rows and 0 <= nc < cols) or city[nr][nc] in "XD":
                    continue
                if dist[nr][nc] == -1:
                    dist[nr][nc] = dist[r][c] + 1
                    owner[nr][nc] = owner[r][c]
                    queue.append((nr, nc))
                elif dist[nr][nc] == dist[r][c] + 1 and owner[nr][nc] != owner[r][c]:
                    owner[nr][nc] = -2
        served = [0] * len(marts)
        for r in range(rows):
            for c in range(cols):
                if city[r][c] == "C" and owner[r][c] >= 0:
                    served[owner[r][c]] += 1
        best = -1
        for i, count in enumerate(served):
            # marts is in row-major order, so the first maximum wins ties.
            if count > 0 and (best == -1 or count > served[best]):
                best = i
        return marts[best] if best >= 0 else [-1, -1]
