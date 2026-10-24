# Cut every leaf (later, every marked node) off the root at the lowest total
# edge weight. Bottom up: a subtree either pays for the edge above it or pays
# what it costs to cut everything inside it, whichever is cheaper.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def minCut(self, n: int, edges: List[List[int]]) -> int:
        children = [[] for _ in range(n)]
        for parent, child, weight in edges:
            children[parent].append((child, weight))

        def inside(node):
            # Cost to cut every leaf below node off node. A leaf has nothing
            # below it, so the only way to cut it off is the edge above it.
            if not children[node]:
                return float('inf')
            return sum(min(weight, inside(child)) for child, weight in children[node])

        return inside(0)

    # ---- level 2 ----------------------------------------------------------
    def minCutTree(self, n: int, edges: List[List[int]], root: int) -> int:
        return self._cut(n, edges, root, None)

    # ---- level 3 ----------------------------------------------------------
    def minCutMarked(self, n: int, edges: List[List[int]], root: int, marked: List[int]) -> int:
        must = [False] * n
        for node in marked:
            must[node] = True
        return self._cut(n, edges, root, must)

    def _cut(self, n, edges, root, must):
        # Orient the tree from the root with an explicit stack: a chain of
        # thousands of nodes would overflow a recursive walk.
        adjacent = [[] for _ in range(n)]
        for u, v, weight in edges:
            adjacent[u].append((v, weight))
            adjacent[v].append((u, weight))
        parent = [-1] * n
        up = [0] * n
        seen = [False] * n
        seen[root] = True
        order = []
        stack = [root]
        while stack:
            node = stack.pop()
            order.append(node)
            for nxt, weight in adjacent[node]:
                if not seen[nxt]:
                    seen[nxt] = True
                    parent[nxt] = node
                    up[nxt] = weight
                    stack.append(nxt)

        child_count = [0] * n
        for node in order[1:]:
            child_count[parent[node]] += 1

        # Children come after their parent in `order`, so walking it backwards
        # finishes every subtree before the node above it needs the total.
        inside = [0] * n
        for node in reversed(order[1:]):
            cut_off = must[node] if must is not None else child_count[node] == 0
            below = float('inf') if cut_off else inside[node]
            inside[parent[node]] += min(up[node], below)
        return inside[root]
