# The bytes held so far are kept as disjoint ranges, sorted by start, in two
# parallel lists so bisect can find the ranges a new piece touches. A receive
# folds those ranges into one, and the bytes it adds are its length minus what
# the folded ranges already covered. The gaps between the ranges are the
# missing bytes, which is all the chunk questions need.
from bisect import bisect_left, bisect_right
from typing import Iterator, List, Tuple


class FileDownloader:

    def __init__(self, fileSize: int, chunkSize: int):
        self._size = fileSize
        self._chunk = chunkSize
        self._starts: List[int] = []
        self._ends: List[int] = []
        self._held = 0

    def _gaps(self) -> Iterator[Tuple[int, int]]:
        """The missing bytes as ranges, lowest first."""
        next_free = 0
        for start, end in zip(self._starts, self._ends):
            if start > next_free:
                yield next_free, start - 1
            next_free = end + 1
        if next_free < self._size:
            yield next_free, self._size - 1

    # ---- level 1 ----------------------------------------------------------
    def receive(self, start: int, end: int) -> int:
        # Ranges that overlap the new piece or touch it end to end.
        lo = bisect_left(self._ends, start - 1)
        hi = bisect_right(self._starts, end + 1)
        added = end - start + 1
        new_start, new_end = start, end
        for i in range(lo, hi):
            a, b = self._starts[i], self._ends[i]
            overlap = min(b, end) - max(a, start) + 1
            if overlap > 0:
                added -= overlap
            new_start = min(new_start, a)
            new_end = max(new_end, b)
        self._starts[lo:hi] = [new_start]
        self._ends[lo:hi] = [new_end]
        self._held += added
        return added

    def isComplete(self) -> bool:
        return self._held == self._size

    # ---- level 2 ----------------------------------------------------------
    def missingChunks(self) -> List[int]:
        missing: List[int] = []
        for gap_start, gap_end in self._gaps():
            first = gap_start // self._chunk
            if missing and missing[-1] == first:
                first += 1  # the previous gap already named this chunk
            missing.extend(range(first, gap_end // self._chunk + 1))
        return missing

    # ---- level 3 ----------------------------------------------------------
    def nextRequests(self, k: int) -> List[List[int]]:
        requests: List[List[int]] = []
        if k <= 0:
            return requests
        for gap_start, gap_end in self._gaps():
            at = gap_start
            while at <= gap_end:
                boundary = (at // self._chunk + 1) * self._chunk - 1
                stop = min(gap_end, boundary)
                requests.append([at, stop])
                if len(requests) == k:
                    return requests
                at = stop + 1
        return requests
