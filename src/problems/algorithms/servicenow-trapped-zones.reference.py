# Kosaraju's two passes find the zones. A zone is trapped when roads come
# into it from other zones and none go out, so level 2 only has to look at
# the roads whose two ends sit in different zones.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def findZones(self, n: int, connections: List[List[int]]) -> List[List[int]]:
        zone = self.zoneOf(n, connections)
        return self.groups(n, zone, set(zone))

    def zoneOf(self, n: int, connections: List[List[int]]) -> List[int]:
        out = [[] for _ in range(n)]
        back = [[] for _ in range(n)]
        for a, b in connections:
            out[a].append(b)
            back[b].append(a)
        # Pass 2: last finished first, walk the roads backwards. Each walk
        # stays inside one zone, because every zone it could leak into was
        # already labelled.
        zone = [-1] * n
        label = 0
        for start in reversed(self.finishOrder(n, out)):
            if zone[start] == -1:
                self.flood(start, label, back, zone)
                label += 1
        return zone

    def finishOrder(self, n: int, out: List[List[int]]) -> List[int]:
        # Pass 1: list the cities in the order their search finishes. An
        # explicit stack, so a 2,000 city chain needs no deep recursion.
        seen = [False] * n
        finished = []
        for start in range(n):
            if seen[start]:
                continue
            seen[start] = True
            stack = [(start, 0)]
            while stack:
                city, next_road = stack.pop()
                if next_road == len(out[city]):
                    finished.append(city)
                    continue
                stack.append((city, next_road + 1))
                nxt = out[city][next_road]
                if not seen[nxt]:
                    seen[nxt] = True
                    stack.append((nxt, 0))
        return finished

    def flood(self, start: int, label: int, back: List[List[int]], zone: List[int]) -> None:
        zone[start] = label
        stack = [start]
        while stack:
            city = stack.pop()
            for prev in back[city]:
                if zone[prev] == -1:
                    zone[prev] = label
                    stack.append(prev)

    def groups(self, n: int, zone: List[int], keep: set) -> List[List[int]]:
        # Cities go in increasing order, and a zone's list starts when its
        # smallest city is reached, so the zones come out ordered too.
        members = {}
        for city in range(n):
            if zone[city] in keep:
                members.setdefault(zone[city], []).append(city)
        return list(members.values())

    # ---- level 2 ----------------------------------------------------------
    def findTrappedZones(self, n: int, connections: List[List[int]]) -> List[List[int]]:
        zone = self.zoneOf(n, connections)
        entered, left = set(), set()
        for a, b in connections:
            if zone[a] != zone[b]:
                left.add(zone[a])
                entered.add(zone[b])
        return self.groups(n, zone, entered - left)
