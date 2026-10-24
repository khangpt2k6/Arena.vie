# Conversations arrive with strictly increasing timestamps and every query
# time is at least the last time seen, so the oldest active conversation is
# always the first to expire. A deque in arrival order gives each expiry in
# O(1), a running sum gives the average in O(1), and a count per score (there
# are only five) gives an update in O(1) and a percentile in O(5).
from collections import deque
from typing import Deque, Dict, List, Tuple


class CSATTracker:

    def __init__(self, windowSize: int):
        self._window = windowSize
        self._queue: Deque[Tuple[int, str]] = deque()  # (timestamp, id), oldest first
        self._score: Dict[str, int] = {}  # active conversations only
        self._sum = 0
        self._counts: List[int] = [0] * 6  # _counts[s] = active conversations scored s
        self._latest = None  # the latest time the tracker has seen

    def _advance(self, now: int) -> None:
        # Time never goes back, so whatever expires now stays expired.
        self._latest = now
        while self._queue and now - self._queue[0][0] > self._window:
            _, conversation_id = self._queue.popleft()
            score = self._score.pop(conversation_id)
            self._sum -= score
            self._counts[score] -= 1

    # ---- level 1 ----------------------------------------------------------
    def record(self, conversationId: str, score: int, timestamp: int) -> None:
        self._advance(timestamp)
        self._queue.append((timestamp, conversationId))
        self._score[conversationId] = score
        self._sum += score
        self._counts[score] += 1

    def getAverage(self, currentTime: int) -> float:
        self._advance(currentTime)
        if not self._score:
            return 0.0
        return self._sum / len(self._score)

    # ---- level 2 ----------------------------------------------------------
    def update(self, conversationId: str, score: int) -> None:
        # _score only holds conversations still active at the latest time, so
        # an expired or unknown id is simply not there.
        old = self._score.get(conversationId)
        if old is None:
            return
        self._score[conversationId] = score
        self._sum += score - old
        self._counts[old] -= 1
        self._counts[score] += 1

    # ---- level 3 ----------------------------------------------------------
    def getPercentile(self, currentTime: int, p: int) -> int:
        self._advance(currentTime)
        n = len(self._score)
        if n == 0:
            return -1
        # Nearest rank: the smallest rank r with r / n >= p / 100. Integer
        # math, because ceil(p / 100 * n) is 8 for p = 7, n = 100 in floats.
        rank = (p * n + 99) // 100
        seen = 0
        for score in range(1, 6):
            seen += self._counts[score]
            if seen >= rank:
                return score
        return 5
