# Topological order with a min-heap. A student can join the line once their
# parent stands in it, and the students who can join right now are exactly the
# ones whose parent already stands there (or who have no parent). Taking the
# smallest of them every time gives the smallest lineup: any other choice puts
# a bigger number at this position, and taking the smallest never blocks
# anybody, because joining only frees more students. O(n log n).


class Solution:
    def studentLineup(self, parent: List[int]) -> List[int]:
        n = len(parent)
        children = [[] for _ in range(n)]
        ready = []
        for student, boss in enumerate(parent):
            if boss == -1:
                ready.append(student)
            else:
                children[boss].append(student)
        heapq.heapify(ready)
        line = []
        while ready:
            student = heapq.heappop(ready)
            line.append(student)
            for child in children[student]:
                heapq.heappush(ready, child)
        return line
