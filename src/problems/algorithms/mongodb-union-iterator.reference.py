# A lazy merge. Every input iterator is read one value ahead, and next() hands
# out the smallest lookahead, dropping the equal ones on other inputs too.
# Nothing is copied. The lookaheads sit in a min-heap, so a call costs O(log k)
# for k inputs, which is O(1) for the two inputs of level 1.
import heapq
from typing import List


class ListIterator:
    """Given by the interviewer. Do not change it. Yields its values in
    strictly increasing order, each one once."""

    def __init__(self, values: List[int]):
        self._values = values
        self._index = 0

    def hasNext(self) -> bool:
        return self._index < len(self._values)

    def next(self) -> int:
        if not self.hasNext():
            raise RuntimeError("No elements left")
        value = self._values[self._index]
        self._index += 1
        return value


class UnionIterator:

    def __init__(self, *lists: List[int]):
        # Level 1 passes two lists, level 2 any number. The heap holds one
        # (lookahead value, input index) pair per input that has values left.
        # The index breaks ties, so two equal values never compare iterators.
        self._iterators = [ListIterator(values) for values in lists]
        self._heap = []
        for index in range(len(self._iterators)):
            self._refill(index)

    def _refill(self, index: int) -> None:
        source = self._iterators[index]
        if source.hasNext():
            heapq.heappush(self._heap, (source.next(), index))

    # ---- level 1 ----------------------------------------------------------
    def hasNext(self) -> bool:
        # Reads state only, so calling it twice in a row is safe.
        return bool(self._heap)

    def next(self) -> int:
        value, index = heapq.heappop(self._heap)
        self._refill(index)
        # The same value may be the lookahead of other inputs too. Each input
        # is strictly increasing, so those copies are all at the top now.
        while self._heap and self._heap[0][0] == value:
            _, other = heapq.heappop(self._heap)
            self._refill(other)
        return value

    # ---- level 2 ----------------------------------------------------------
    # Nothing new: the constructor above already takes any number of lists.
