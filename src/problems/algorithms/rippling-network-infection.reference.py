# Three questions about one network. A cable works both ways, so each one goes
# into the adjacency list in both directions. Every walk is a breadth first
# search over a list that grows while it is read, never recursion: a chain of
# computers can be far deeper than Python's recursion limit.


def _neighbors(n: int, connections: List[List[int]]) -> List[List[int]]:
    neighbors = [[] for _ in range(n)]
    for a, b in connections:
        neighbors[a].append(b)
        neighbors[b].append(a)
    return neighbors


def _components(neighbors: List[List[int]], skip: List[bool]) -> List[int]:
    """A component label for every computer, and -1 for a skipped one."""
    label = [-1] * len(neighbors)
    count = 0
    for start in range(len(neighbors)):
        if label[start] >= 0 or skip[start]:
            continue
        label[start] = count
        queue = [start]
        for computer in queue:  # the list grows while we walk it
            for nxt in neighbors[computer]:
                if label[nxt] < 0 and not skip[nxt]:
                    label[nxt] = count
                    queue.append(nxt)
        count += 1
    return label


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def infectionTime(self, n: int, connections: List[List[int]], infected: List[int]) -> int:
        neighbors = _neighbors(n, connections)
        # One search seeded with every infected computer at minute 0. A
        # computer is reached first from its nearest source, which is the
        # minute it gets infected.
        minute = [-1] * n
        for computer in infected:
            minute[computer] = 0
        queue = list(infected)
        for computer in queue:
            for nxt in neighbors[computer]:
                if minute[nxt] < 0:
                    minute[nxt] = minute[computer] + 1
                    queue.append(nxt)
        # Every computer joins the queue exactly once, if it is reached at all.
        return max(minute) if len(queue) == n else -1

    # ---- level 2 ----------------------------------------------------------
    def bestToClean(self, n: int, connections: List[List[int]], infected: List[int]) -> int:
        label = _components(_neighbors(n, connections), [False] * n)
        size = Counter(label)
        sources = Counter(label[computer] for computer in infected)

        # A cleaned computer only stays clean when nothing else in its
        # component was infected. Then the whole component is saved.
        def saved(computer: int) -> int:
            part = label[computer]
            return size[part] if sources[part] == 1 else 0

        return min(infected, key=lambda computer: (-saved(computer), computer))

    # ---- level 3 ----------------------------------------------------------
    def bestToIsolate(self, n: int, connections: List[List[int]], infected: List[int]) -> int:
        neighbors = _neighbors(n, connections)
        is_infected = [False] * n
        for computer in infected:
            is_infected[computer] = True
        # Components of the clean computers alone, and which infected
        # computers have a cable into each one.
        label = _components(neighbors, is_infected)
        size = Counter(label)
        touching = defaultdict(set)
        for computer in infected:
            for nxt in neighbors[computer]:
                if not is_infected[nxt]:
                    touching[label[nxt]].add(computer)
        # A clean component reached by one infected computer only is saved
        # by removing that one. Reached by two or more, it is lost anyway.
        saved = Counter()
        for part, sources in touching.items():
            if len(sources) == 1:
                saved[next(iter(sources))] += size[part]
        return min(infected, key=lambda computer: (-saved[computer], computer))
