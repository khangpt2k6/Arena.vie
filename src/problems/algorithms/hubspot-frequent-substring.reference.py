# Levels 1 and 2 are methods on Solution over a text you already have. Level
# 3 has to remember what it read between calls, so it is a design class.
from typing import List


def _window_counts(text, k):
    """Every length-k window of text, counted, in first occurrence order.

    A dict keeps insertion order, and windows are inserted in the order they
    first start, so the dict itself carries the tie-break.
    """
    counts = {}
    for start in range(len(text) - k + 1):
        window = text[start:start + k]
        counts[window] = counts.get(window, 0) + 1
    return counts


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def mostFrequent(self, text: str, k: int) -> str:
        counts = _window_counts(text, k)
        # max() returns the first of several equal maxima, which is the
        # earliest first occurrence because of the dict's order.
        return max(counts, key=counts.get) if counts else ''

    # ---- level 2 ----------------------------------------------------------
    def topFrequent(self, text: str, k: int, n: int) -> List[str]:
        counts = _window_counts(text, k)
        # sorted() is stable, so sorting on the count alone keeps equal counts
        # in first occurrence order.
        return sorted(counts, key=lambda window: -counts[window])[:n]


# ---- level 3 ----------------------------------------------------------
class _WindowIndex:
    """Every length-k window read so far, counted, for one value of k.

    It remembers where it stopped reading, so a later query only reads the
    windows that start after that point. The leader is kept up to date as
    counts change, which works because counts only ever go up.
    """

    def __init__(self, k):
        self._k = k
        self._counts = {}  # window -> count, in first occurrence order
        self._first = {}  # window -> start of its first occurrence
        self._next_start = 0
        self._leader = ''

    def catch_up(self, chars):
        """Count every window that starts at or after the last stop."""
        last_start = len(chars) - self._k
        if last_start < self._next_start:
            return
        segment = ''.join(chars[self._next_start:])
        for offset in range(last_start - self._next_start + 1):
            self._count(segment[offset:offset + self._k], self._next_start + offset)
        self._next_start = last_start + 1

    def _count(self, window, start):
        if window not in self._counts:
            self._counts[window] = 0
            self._first[window] = start
        self._counts[window] += 1
        if self._beats_leader(window):
            self._leader = window

    def _beats_leader(self, window):
        if not self._leader:
            return True
        mine, theirs = self._counts[window], self._counts[self._leader]
        return mine > theirs or (mine == theirs and self._first[window] < self._first[self._leader])

    def leader(self):
        return self._leader

    def top(self, n):
        ranked = sorted(self._counts, key=lambda window: -self._counts[window])
        return ranked[:n]


class SubstringStream:
    """The same questions over a text that keeps growing."""

    def __init__(self, text: str):
        self._chars = list(text)
        self._indexes = {}

    def add(self, chunk: str) -> int:
        self._chars.extend(chunk)
        return len(self._chars)

    def leader(self, k: int) -> str:
        return self._index(k).leader()

    def ranking(self, k: int, n: int) -> List[str]:
        return self._index(k).top(n)

    def _index(self, k):
        """The index for k, brought up to date with everything read so far."""
        if k not in self._indexes:
            self._indexes[k] = _WindowIndex(k)
        index = self._indexes[k]
        index.catch_up(self._chars)
        return index
