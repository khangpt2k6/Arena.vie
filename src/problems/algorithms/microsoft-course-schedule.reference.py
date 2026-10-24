# Dependencies are edges of a directed graph, and every level is Kahn's
# algorithm: count the unmet dependencies of each node, start from the nodes
# with none, and release a node's dependents as it finishes. A cycle is
# whatever never gets released.
import heapq
from collections import deque
from typing import Dict, List


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def canFinish(self, numJobs: int, dependencies: List[List[int]]) -> bool:
        dependents = [[] for _ in range(numJobs)]
        waiting = [0] * numJobs  # unmet dependencies per job
        for job, before in dependencies:
            dependents[before].append(job)
            waiting[job] += 1

        ready = deque(job for job in range(numJobs) if waiting[job] == 0)
        done = 0
        while ready:
            job = ready.popleft()
            done += 1
            for after in dependents[job]:
                waiting[after] -= 1
                if waiting[after] == 0:
                    ready.append(after)
        # A job on a cycle waits on itself, so it never reaches zero.
        return done == numJobs

    # ---- level 2 ----------------------------------------------------------
    def jobOrder(self, numJobs: int, dependencies: List[List[int]]) -> List[int]:
        dependents = [[] for _ in range(numJobs)]
        waiting = [0] * numJobs
        for job, before in dependencies:
            dependents[before].append(job)
            waiting[job] += 1

        # A min-heap instead of a queue: of all the jobs that are ready, the
        # smallest id runs first, which makes the order unique.
        ready = [job for job in range(numJobs) if waiting[job] == 0]
        heapq.heapify(ready)
        order = []
        while ready:
            job = heapq.heappop(ready)
            order.append(job)
            for after in dependents[job]:
                waiting[after] -= 1
                if waiting[after] == 0:
                    heapq.heappush(ready, after)
        return order if len(order) == numJobs else []

    # ---- level 3 ----------------------------------------------------------
    def finishOrder(self, results: List[List[str]]) -> List[str]:
        after: Dict[str, set] = {}
        waiting: Dict[str, int] = {}
        for racer in (name for pair in results for name in pair):
            if racer not in after:
                after[racer] = set()
                waiting[racer] = 0
        for first, second in results:
            if second not in after[first]:  # a repeated result is one edge
                after[first].add(second)
                waiting[second] += 1

        ready = [racer for racer in after if waiting[racer] == 0]
        order = []
        ambiguous = False
        while ready:
            # Two racers ready at once means nothing says which of them
            # finished first. Keep going anyway: a conflict outranks it.
            if len(ready) > 1:
                ambiguous = True
            racer = ready.pop()
            order.append(racer)
            for slower in after[racer]:
                waiting[slower] -= 1
                if waiting[slower] == 0:
                    ready.append(slower)

        if len(order) < len(after):
            return ["INVALID"]
        if ambiguous:
            return ["INCOMPLETE"]
        return order
