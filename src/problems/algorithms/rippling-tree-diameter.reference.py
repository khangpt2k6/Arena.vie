# Two breadth first walks. The server farthest from any start is one end of a
# longest path, and the server farthest from that end is the other, so the
# second walk's largest distance is the answer. Iterative throughout: a chain
# of servers is far deeper than Python's recursion limit.


def _farthest(start: int, neighbors: List[List[int]]) -> Tuple[int, int]:
    """The server farthest from start, and how many cables away it is."""
    distance = [-1] * len(neighbors)
    distance[start] = 0
    order = [start]
    for server in order:  # order grows while we walk it
        for nxt in neighbors[server]:
            if distance[nxt] < 0:
                distance[nxt] = distance[server] + 1
                order.append(nxt)
    # A breadth first walk reaches servers in order of distance, so the last
    # one reached is a farthest one.
    return order[-1], distance[order[-1]]


class Solution:
    def longestPath(self, gNodes: int, gFrom: List[int], gTo: List[int]) -> int:
        neighbors = [[] for _ in range(gNodes + 1)]
        for a, b in zip(gFrom, gTo):
            neighbors[a].append(b)
            neighbors[b].append(a)
        end, _ = _farthest(1, neighbors)
        _, length = _farthest(end, neighbors)
        return length
