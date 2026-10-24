# Three questions about one replication network. Links are one way, so each
# goes into the adjacency list once, from u to v. Levels 1 and 2 are Dijkstra
# with a binary heap; level 3 caps the number of links, which Dijkstra cannot
# do on its own, so it relaxes every link once per allowed hop instead.


def _links(n: int, times: List[List[int]]) -> List[List[tuple]]:
    """links[u] holds (v, w) for every link out of u. Nodes are 1 to n."""
    links = [[] for _ in range(n + 1)]
    for u, v, w in times:
        links[u].append((v, w))
    return links


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def networkDelayTime(self, times: List[List[int]], n: int, k: int) -> int:
        links = _links(n, times)
        dist = [-1] * (n + 1)
        heap = [(0, k)]
        while heap:
            d, u = heapq.heappop(heap)
            if dist[u] >= 0:
                continue  # an older, longer entry for a node already settled
            dist[u] = d
            for v, w in links[u]:
                if dist[v] < 0:
                    heapq.heappush(heap, (d + w, v))
        reached = dist[1:]
        return -1 if min(reached) < 0 else max(reached)

    # ---- level 2 ----------------------------------------------------------
    def fastestRoute(self, times: List[List[int]], n: int, k: int, target: int) -> List[int]:
        # The heap orders whole labels: time, then links, then the route
        # itself. Python compares tuples and lists element by element, so the
        # first label popped for a node is the one the tie rule wants.
        links = _links(n, times)
        best = [None] * (n + 1)
        heap = [(0, 0, [k])]
        while heap:
            d, hops, route = heapq.heappop(heap)
            u = route[-1]
            if best[u] is not None:
                continue
            best[u] = route
            if u == target:
                return route
            for v, w in links[u]:
                if best[v] is None:
                    heapq.heappush(heap, (d + w, hops + 1, route + [v]))
        return []

    # ---- level 3 ----------------------------------------------------------
    def cheapestWithinStops(self, times: List[List[int]], n: int, k: int, target: int, stops: int) -> int:
        # Round r leaves cost[v] as the fastest time over at most r links.
        # Reading from last round's copy keeps one round from chaining two
        # links together.
        INF = float('inf')
        cost = [INF] * (n + 1)
        cost[k] = 0
        for _ in range(stops + 1):
            previous = cost[:]
            for u, v, w in times:
                if previous[u] + w < cost[v]:
                    cost[v] = previous[u] + w
        return -1 if cost[target] == INF else cost[target]
