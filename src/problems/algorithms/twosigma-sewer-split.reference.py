# Cutting the pipe above node v leaves two parts: everything that drains
# through v, and the rest. So one pass that totals the flow through every node
# is enough: the two parts are flow[v] and total - flow[v].


class Solution:
    def drainagePartition(self, parent: List[int], inflow: List[int]) -> int:
        flow = self.flowThrough(parent, inflow)
        total = flow[0]
        # One candidate cut per node other than the root.
        return min(abs(total - 2 * flow[node]) for node in range(1, len(parent)))

    def flowThrough(self, parent: List[int], inflow: List[int]) -> List[int]:
        # parent[i] < i, so walking the indices backwards finishes every
        # node before its parent is read. No recursion, no child lists.
        flow = list(inflow)
        for node in range(len(parent) - 1, 0, -1):
            flow[parent[node]] += flow[node]
        return flow
