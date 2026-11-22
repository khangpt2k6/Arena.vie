# Level 1 is a disjoint set (union-find): every server points toward a root,
# and two servers share a component when they reach the same root. Union by
# size and path compression keep those paths short. Level 2 needs links to
# come out again, which union-find cannot do, so it finds the critical links
# (bridges) with one depth-first search instead.


# ---- level 1 ----------------------------------------------------------
class NetworkLinks:
    def __init__(self, n: int):
        self._parent = list(range(n))
        self._size = [1] * n
        self._count = n

    def connect(self, a: int, b: int) -> bool:
        root_a, root_b = self._find(a), self._find(b)
        if root_a == root_b:
            return False
        if self._size[root_a] < self._size[root_b]:
            root_a, root_b = root_b, root_a
        # The smaller tree goes under the larger one, so no path grows long.
        self._parent[root_b] = root_a
        self._size[root_a] += self._size[root_b]
        self._count -= 1
        return True

    def isConnected(self, a: int, b: int) -> bool:
        return self._find(a) == self._find(b)

    def components(self) -> int:
        return self._count

    def _find(self, server: int) -> int:
        root = server
        while self._parent[root] != root:
            root = self._parent[root]
        # Path compression: point every server on the way straight at the root.
        while server != root:
            next_server = self._parent[server]
            self._parent[server] = root
            server = next_server
        return root


# ---- level 2 ----------------------------------------------------------
class _BridgeSearch:
    """One depth-first search over the network.

    It records when each server is first reached (its number) and the
    smallest number its subtree can reach without the link it came in by
    (its low value). A tree link is critical when the child's low value is
    still above the parent's number: nothing below has another way back.
    """

    def __init__(self, n, connections):
        self._links = [[] for _ in range(n)]
        for index, (a, b) in enumerate(connections):
            self._links[a].append((b, index))
            self._links[b].append((a, index))
        self._number = [-1] * n
        self._low = [0] * n
        self._clock = 0
        self._critical = []

    def run(self):
        for start in range(len(self._links)):
            if self._number[start] == -1:
                self._search(start)
        return self._critical

    def _search(self, start):
        # An explicit stack of (server, link it came in by, next neighbour to
        # look at), so a long chain of servers needs no deep recursion.
        self._reach(start)
        stack = [(start, -1, 0)]
        while stack:
            server, via, at = stack.pop()
            if at == len(self._links[server]):
                self._finish(server, stack)
                continue
            stack.append((server, via, at + 1))
            nxt, link = self._links[server][at]
            if link == via:
                continue
            if self._number[nxt] == -1:
                self._reach(nxt)
                stack.append((nxt, link, 0))
            else:
                self._low[server] = min(self._low[server], self._number[nxt])

    def _reach(self, server):
        self._number[server] = self._low[server] = self._clock
        self._clock += 1

    def _finish(self, server, stack):
        # The entry under a finished server is its parent's.
        if not stack:
            return
        parent = stack[-1][0]
        self._low[parent] = min(self._low[parent], self._low[server])
        if self._low[server] > self._number[parent]:
            self._critical.append([parent, server])


class Solution:
    def criticalConnections(self, n: int, connections: List[List[int]]) -> List[List[int]]:
        return _BridgeSearch(n, connections).run()
