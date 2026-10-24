# Running totals for the mean, a count per value for the mode, and two heaps
# around the middle for the median. Nothing ever sorts the whole stream, so a
# query costs O(1) or O(log n) however long the stream gets.
import heapq
from collections import Counter
from typing import List


class SideHeap:
    """One half of the stream as a heap, with removals done lazily.

    A removed value stays in the heap until it reaches the top, and `size`
    counts only the values still live. The top is always live.
    """

    def __init__(self, sign: int):
        self._sign = sign  # -1 makes heapq a max heap
        self._heap: List[int] = []
        self._dead = Counter()  # value -> copies removed but still in _heap
        self.size = 0

    def top(self) -> int:
        return self._sign * self._heap[0]

    def push(self, value: int) -> None:
        heapq.heappush(self._heap, self._sign * value)
        self.size += 1

    def pop(self) -> int:
        value = self.top()
        heapq.heappop(self._heap)
        self.size -= 1
        self._prune()
        return value

    def discard(self, value: int) -> None:
        self._dead[value] += 1
        self.size -= 1
        self._prune()

    def _prune(self) -> None:
        while self._heap and self._dead[self.top()]:
            self._dead[self.top()] -= 1
            heapq.heappop(self._heap)


class StreamStats:

    def __init__(self):
        self._count = 0
        self._total = 0
        self._seen = Counter()  # value -> how many copies are in the stream
        # (-copies, value) pairs. A pair whose copies no longer match _seen is
        # stale and is dropped when it reaches the top.
        self._modes: List[tuple] = []
        self._low = SideHeap(-1)  # the smaller half, largest on top
        self._high = SideHeap(1)  # the larger half, smallest on top

    # ---- level 1 ----------------------------------------------------------
    def add(self, num: int) -> None:
        self._count += 1
        self._total += num
        self._count_value(num, 1)
        if self._low.size == 0 or num <= self._low.top():
            self._low.push(num)
        else:
            self._high.push(num)
        self._rebalance()

    def mean(self) -> float:
        return self._total / self._count

    def mode(self) -> int:
        while -self._modes[0][0] != self._seen[self._modes[0][1]]:
            heapq.heappop(self._modes)
        return self._modes[0][1]

    # ---- level 2 ----------------------------------------------------------
    def median(self) -> float:
        # _low holds the extra value when the count is odd.
        if self._low.size > self._high.size:
            return float(self._low.top())
        return (self._low.top() + self._high.top()) / 2

    # ---- level 3 ----------------------------------------------------------
    def remove(self, num: int) -> bool:
        if self._seen[num] == 0:
            return False
        self._count -= 1
        self._total -= num
        self._count_value(num, -1)
        # Every value in _low is at most _low.top() and every value in _high
        # is at least it, so this picks a half that really holds a copy.
        if num <= self._low.top():
            self._low.discard(num)
        else:
            self._high.discard(num)
        self._rebalance()
        return True

    def _count_value(self, num: int, delta: int) -> None:
        self._seen[num] += delta
        if self._seen[num]:
            heapq.heappush(self._modes, (-self._seen[num], num))

    def _rebalance(self) -> None:
        # Keep _low the same size as _high or one bigger.
        if self._low.size > self._high.size + 1:
            self._high.push(self._low.pop())
        elif self._low.size < self._high.size:
            self._low.push(self._high.pop())
