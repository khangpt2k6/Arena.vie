# An OrderedDict keeps the entries from least to most recently used, so a hit
# is move_to_end and an eviction is popitem(last=False), both O(1). Deadlines
# sit in a min-heap, and every call first drops the entries whose time is up,
# so an expired entry never takes space and is never the one evicted.
import heapq
from collections import OrderedDict
from typing import Dict, List, Tuple

MISSING = -1


class LRUCache:

    def __init__(self, capacity: int):
        self._capacity = capacity
        self._entries: "OrderedDict[int, int]" = OrderedDict()  # LRU first
        self._now = 0
        self._deadline: Dict[int, int] = {}  # only keys put with a TTL
        self._heap: List[Tuple[int, int]] = []  # (deadline, key), may be stale
        self._hits = 0
        self._misses = 0
        self._evictions = 0
        self._expirations = 0

    def _expire(self) -> None:
        # A heap entry is stale when the key was put again since: its
        # deadline moved, or a plain put cleared it. Skip those.
        while self._heap and self._heap[0][0] <= self._now:
            deadline, key = heapq.heappop(self._heap)
            if self._deadline.get(key) == deadline:
                del self._deadline[key]
                del self._entries[key]
                self._expirations += 1

    def _store(self, key: int, value: int) -> None:
        if key in self._entries:
            self._entries.move_to_end(key)
        elif len(self._entries) == self._capacity:
            evicted, _ = self._entries.popitem(last=False)
            self._deadline.pop(evicted, None)
            self._evictions += 1
        self._entries[key] = value

    # ---- level 1 ----------------------------------------------------------
    def get(self, key: int) -> int:
        self._expire()
        if key not in self._entries:
            self._misses += 1
            return MISSING
        self._hits += 1
        self._entries.move_to_end(key)
        return self._entries[key]

    def put(self, key: int, value: int) -> None:
        self._expire()
        self._store(key, value)
        self._deadline.pop(key, None)  # a plain put never expires

    # ---- level 2 ----------------------------------------------------------
    def advance(self, seconds: int) -> None:
        self._now += seconds
        self._expire()

    def putWithTtl(self, key: int, value: int, ttl: int) -> None:
        self._expire()
        self._store(key, value)
        deadline = self._now + ttl
        self._deadline[key] = deadline
        heapq.heappush(self._heap, (deadline, key))

    # ---- level 3 ----------------------------------------------------------
    def stats(self) -> List[int]:
        self._expire()
        return [self._hits, self._misses, self._evictions, self._expirations]

    def resize(self, capacity: int) -> int:
        self._expire()
        self._capacity = capacity
        evicted = 0
        while len(self._entries) > capacity:
            key, _ = self._entries.popitem(last=False)
            self._deadline.pop(key, None)
            evicted += 1
        self._evictions += evicted
        return evicted
