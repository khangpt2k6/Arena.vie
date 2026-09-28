from collections import deque


class HitCounter:
    """A queue of (timestamp, count) pairs, oldest at the front.

    Timestamps never decrease, so the oldest hit is always at the front and
    every hit that has left the window can be dropped from there. Hits that
    share a timestamp share one entry, so memory is bounded by the window
    length rather than by the number of hits. A running total makes get_hits
    a matter of dropping stale entries and reading one number.
    """

    def __init__(self, window=300):
        self._window = window
        self._buckets = deque()
        self._total = 0

    def hit(self, timestamp):
        if self._buckets and self._buckets[-1][0] == timestamp:
            self._buckets[-1][1] += 1
        else:
            self._buckets.append([timestamp, 1])
        self._total += 1
        self._expire(timestamp)

    def get_hits(self, timestamp):
        self._expire(timestamp)
        return self._total

    def _expire(self, now):
        """Drop every hit at or before now - window. Those are out of the window."""
        cutoff = now - self._window
        while self._buckets and self._buckets[0][0] <= cutoff:
            _, count = self._buckets.popleft()
            self._total -= count
