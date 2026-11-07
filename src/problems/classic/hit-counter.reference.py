import heapq


class HitCounter:
    """Hit counts per second, plus a heap of the seconds that hold hits.

    Part 1 alone could use a plain queue: hits arrive in time order, so the
    oldest one is always at the front. Part 2 lets a hit arrive late, so the
    oldest second is no longer the last one appended. A min heap still hands
    back the oldest second in O(log n), and a dict from second to count keeps
    a burst of hits in one second as a single entry. A running total means
    get_hits only drops what has left the window and reads one number.
    """

    def __init__(self, window=300):
        self._window = window
        self._counts = {}
        self._seconds = []
        self._total = 0

    def hit(self, timestamp):
        if timestamp not in self._counts:
            self._counts[timestamp] = 0
            heapq.heappush(self._seconds, timestamp)
        self._counts[timestamp] += 1
        self._total += 1

    def get_hits(self, timestamp):
        self._expire(timestamp)
        return self._total

    def _expire(self, now):
        """Drop every second at or before now - window. Those are out of the window."""
        cutoff = now - self._window
        while self._seconds and self._seconds[0] <= cutoff:
            second = heapq.heappop(self._seconds)
            self._total -= self._counts.pop(second)
