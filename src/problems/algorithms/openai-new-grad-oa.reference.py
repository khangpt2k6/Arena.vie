# Three short questions in the shape of one timed assessment. Each one is a
# single pass once the right table is built first.
from typing import List

COLORS = 'BGR'  # the column order of a price row, and the alphabetical order


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def followLinks(self, n: int, links: List[List[int]], start: int) -> int:
        target = [-1] * n  # where each node's one link goes, -1 for none
        for source, destination in links:
            target[source] = destination

        visited = [False] * n
        node = start
        visited[node] = True
        # Stop on a node with no link, or on the node whose link points back
        # at something the walk has already stood on.
        while target[node] != -1 and not visited[target[node]]:
            node = target[node]
            visited[node] = True
        return node

    # ---- level 2 ----------------------------------------------------------
    def shirtColors(self, prices: List[List[int]]) -> str:
        days = len(prices)
        # best[day][color]: the cheapest total for this day through the last
        # day, given this day wears that color. Filled from the last day back,
        # so the plan can be read off from the first day forward.
        best = [[0, 0, 0] for _ in range(days)]
        for day in range(days - 1, -1, -1):
            for color in range(3):
                rest = 0
                if day + 1 < days:
                    rest = min(best[day + 1][other] for other in range(3) if other != color)
                best[day][color] = prices[day][color] + rest

        plan = []
        previous = -1
        for day in range(days):
            allowed = [color for color in range(3) if color != previous]
            # min() keeps the first of equal totals, and B, G, R is already
            # alphabetical, so every tie goes to the earlier letter.
            previous = min(allowed, key=lambda color: best[day][color])
            plan.append(COLORS[previous])
        return ''.join(plan)

    # ---- level 3 ----------------------------------------------------------
    def countShopRoutes(self, types: List[int], roads: List[List[int]]) -> int:
        # near[shop][kind]: how many shops of that kind are one road away.
        near = [[0, 0, 0, 0] for _ in types]
        for a, b in roads:
            near[a][types[b]] += 1
            near[b][types[a]] += 1

        routes = 0
        for a, b in roads:
            if types[a] == types[b]:
                continue
            # The road a-b is the middle of the route. The two ends must hold
            # the two kinds the middle does not, one on each side.
            first, second = [kind for kind in range(4) if kind not in (types[a], types[b])]
            one_way = near[a][first] * near[b][second] + near[a][second] * near[b][first]
            routes += 2 * one_way  # each route is also walked backwards
        return routes
