class Solution:
    def _legs(self, routes):
        legs = []
        for entry in routes.split(','):
            if entry.strip():
                origin, dest, carrier, cost = (part.strip() for part in entry.split(':'))
                legs.append((origin, dest, carrier, int(cost)))
        return legs

    def _show(self, legs):
        return ['%s:%s:%s:%d' % leg for leg in legs]

    # ---- level 1 ----------------------------------------------------------
    def directCost(self, routes: str, source: str, target: str) -> int:
        costs = [cost for origin, dest, _, cost in self._legs(routes) if origin == source and dest == target]
        return min(costs) if costs else -1

    # ---- level 2 ----------------------------------------------------------
    def cheapestRoute(self, routes: str, source: str, target: str) -> List[str]:
        # The cheapest leg into each country from source, and out of each country to target.
        into, out_of = {}, {}
        best = None
        for leg in self._legs(routes):
            origin, dest, _, cost = leg
            if origin == source and dest == target and (best is None or cost < best[0]):
                best = (cost, [leg])
            if origin == source and (dest not in into or cost < into[dest][3]):
                into[dest] = leg
            if dest == target and (origin not in out_of or cost < out_of[origin][3]):
                out_of[origin] = leg
        for middle, first in into.items():
            second = out_of.get(middle)
            if second is not None and (best is None or first[3] + second[3] < best[0]):
                best = (first[3] + second[3], [first, second])
        return self._show(best[1]) if best else []

    # ---- level 3 ----------------------------------------------------------
    def cheapestRouteAnyStops(self, routes: str, source: str, target: str) -> List[str]:
        out_of = defaultdict(list)
        for leg in self._legs(routes):
            out_of[leg[0]].append(leg)
        dist, came_by = {source: 0}, {}
        heap = [(0, source)]
        while heap:
            spent, country = heappop(heap)
            if spent > dist[country]:
                continue
            if country == target:
                break
            for leg in out_of[country]:
                total = spent + leg[3]
                if total < dist.get(leg[1], inf):
                    dist[leg[1]] = total
                    came_by[leg[1]] = leg
                    heappush(heap, (total, leg[1]))
        if target not in dist:
            return []
        path, country = [], target
        while country != source:
            path.append(came_by[country])
            country = came_by[country][0]
        return self._show(reversed(path))
