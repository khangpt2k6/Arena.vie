# Sorting more data than fits in memory, in three steps: merge sorted runs
# with a heap, plan the cheapest merge order when only so many runs fit in
# memory at once, then make the runs longer with replacement selection.
from heapq import heapify, heappop, heappush, heapreplace
from typing import List


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def mergeKSorted(self, lists: List[List[int]]) -> List[int]:
        # One cursor per list in a heap of (value, list index, position).
        # The heap never holds more than k entries, one per list, which is
        # all an external merge keeps in memory too.
        heap = [(run[0], i, 0) for i, run in enumerate(lists) if run]
        heapify(heap)
        merged = []
        while heap:
            value, i, pos = heap[0]
            merged.append(value)
            if pos + 1 < len(lists[i]):
                heapreplace(heap, (lists[i][pos + 1], i, pos + 1))
            else:
                heappop(heap)
        return merged

    # ---- level 2 ----------------------------------------------------------
    def mergeCost(self, runSizes: List[int], fanIn: int) -> int:
        # Huffman with fanIn children: always merge the smallest runs, so the
        # big ones are rewritten as few times as possible. Empty runs pad the
        # count until every merge, including the first, takes fanIn runs.
        # Without them the last merge is the short one, and it is the most
        # expensive merge to leave short.
        heap = list(runSizes)
        while (len(heap) - 1) % (fanIn - 1) != 0:
            heap.append(0)
        heapify(heap)
        total = 0
        while len(heap) > 1:
            merged = sum(heappop(heap) for _ in range(fanIn))
            total += merged
            heappush(heap, merged)
        return total

    # ---- level 3 ----------------------------------------------------------
    def replacementSelection(self, data: List[int], memory: int) -> List[List[int]]:
        # The heap holds the numbers that can still join the current run.
        # A number read that is smaller than the last one written cannot, so
        # it waits in `frozen` and seeds the next run. Both together never
        # hold more than `memory` numbers.
        heap = data[:memory]
        heapify(heap)
        frozen = []
        runs = []
        run = []
        for x in data[memory:]:
            smallest = heap[0]
            run.append(smallest)
            if x >= smallest:
                heapreplace(heap, x)
            else:
                heappop(heap)
                frozen.append(x)
            if not heap:
                runs.append(run)
                run = []
                heap, frozen = frozen, []
                heapify(heap)
        # Input is done: drain the current run, then the frozen numbers.
        while heap:
            run.append(heappop(heap))
        if run:
            runs.append(run)
        if frozen:
            runs.append(sorted(frozen))
        return runs
