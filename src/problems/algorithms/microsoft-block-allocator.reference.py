# The free space is a sorted list of free runs, (start, length), never two
# touching. Allocating walks the runs, not the blocks, so a disk with a few
# big holes costs a few steps however many blocks it has. Each file keeps the
# extents it owns, so freeing it never scans the disk either.
from bisect import bisect_left
from typing import Dict, List


class BlockAllocator:

    def __init__(self, n: int):
        self._starts: List[int] = [0]  # free runs, increasing, never touching
        self._lengths: List[int] = [n]  # parallel to _starts
        self._files: Dict[int, List[List[int]]] = {}  # fileId -> its extents
        self._free = n

    def _take(self, index: int, count: int) -> int:
        """Take count blocks off the front of free run index, return the start."""
        start = self._starts[index]
        if count == self._lengths[index]:
            del self._starts[index]
            del self._lengths[index]
        else:
            self._starts[index] += count
            self._lengths[index] -= count
        self._free -= count
        return start

    def _release(self, start: int, length: int) -> None:
        """Give a run back, merged with the free runs that touch it."""
        index = bisect_left(self._starts, start)
        end = start + length
        if index < len(self._starts) and self._starts[index] == end:
            # Touches the run after it: absorb that run.
            length += self._lengths[index]
            del self._starts[index]
            del self._lengths[index]
        if index > 0 and self._starts[index - 1] + self._lengths[index - 1] == start:
            # Touches the run before it: grow that run instead of adding one.
            self._lengths[index - 1] += length
        else:
            self._starts.insert(index, start)
            self._lengths.insert(index, length)
        self._free += end - start

    # ---- level 1 ----------------------------------------------------------
    def allocate(self, size: int, fileId: int) -> int:
        # First fit: the leftmost run long enough.
        for index, length in enumerate(self._lengths):
            if length >= size:
                start = self._take(index, size)
                self._files.setdefault(fileId, []).append([start, size])
                return start
        return -1

    def free(self, fileId: int) -> int:
        extents = self._files.pop(fileId, [])
        for start, length in extents:
            self._release(start, length)
        return sum(length for _, length in extents)

    # ---- level 2 ----------------------------------------------------------
    def freeBlocks(self) -> int:
        return self._free

    def largestFreeRun(self) -> int:
        return max(self._lengths, default=0)

    # ---- level 3 ----------------------------------------------------------
    def allocateExtents(self, size: int, fileId: int) -> List[List[int]]:
        # All or nothing: check the total before touching any run.
        if size > self._free:
            return []
        taken = []
        while size > 0:
            count = min(size, self._lengths[0])
            taken.append([self._take(0, count), count])
            size -= count
        self._files.setdefault(fileId, []).extend([start, length] for start, length in taken)
        return taken
