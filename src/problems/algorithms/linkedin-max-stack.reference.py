# A stack that also answers "what is the largest value" and can remove it.
# Every pushed value gets an id. The stack keeps (value, id) in push order and
# a max-heap keeps the same entries ordered by value, then by newest id. An
# entry removed through one structure is marked dead and skipped by the other
# when it reaches the top: lazy deletion, so nothing is searched for.
import heapq
from typing import List


class MaxStack:

    def __init__(self):
        self._stack = []  # (value, id), push order
        self._heap = []  # (-value, -id): the top is the largest, newest first
        self._dead = set()  # ids already removed through the other structure
        self._next_id = 0

    def _clean_stack(self):
        while self._stack[-1][1] in self._dead:
            self._dead.discard(self._stack.pop()[1])

    def _clean_heap(self):
        while -self._heap[0][1] in self._dead:
            self._dead.discard(-heapq.heappop(self._heap)[1])

    # ---- level 1 ----------------------------------------------------------
    def push(self, x: int) -> None:
        self._stack.append((x, self._next_id))
        heapq.heappush(self._heap, (-x, -self._next_id))
        self._next_id += 1

    def pop(self) -> int:
        self._clean_stack()
        value, ident = self._stack.pop()
        self._dead.add(ident)  # the heap still holds it
        return value

    def top(self) -> int:
        self._clean_stack()
        return self._stack[-1][0]

    def peekMax(self) -> int:
        self._clean_heap()
        return -self._heap[0][0]

    # ---- level 2 ----------------------------------------------------------
    def popMax(self) -> int:
        self._clean_heap()
        neg_value, neg_id = heapq.heappop(self._heap)
        self._dead.add(-neg_id)  # the stack still holds it
        return -neg_value
