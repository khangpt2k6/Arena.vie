# Three short questions in the time of one: count then scan, detect a cycle,
# and sort so the closest pairs sit next to each other.
from collections import Counter
from typing import List


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def firstUniqChar(self, s: str) -> int:
        counts = Counter(s)
        for i, ch in enumerate(s):
            if counts[ch] == 1:
                return i
        return -1

    # ---- level 2 ----------------------------------------------------------
    def isHappy(self, n: int) -> bool:
        # The sequence either reaches 1 or repeats a number. Floyd's two
        # pointers notice the repeat without storing anything.
        def step(x: int) -> int:
            total = 0
            while x:
                x, d = divmod(x, 10)
                total += d * d
            return total

        slow, fast = n, step(n)
        while fast != 1 and slow != fast:
            slow = step(slow)
            fast = step(step(fast))
        return fast == 1

    # ---- level 3 ----------------------------------------------------------
    def minimumAbsDifference(self, arr: List[int]) -> List[List[int]]:
        # After sorting, the closest pair is always two neighbours.
        a = sorted(arr)
        gap = min(b - x for x, b in zip(a, a[1:]))
        return [[x, b] for x, b in zip(a, a[1:]) if b - x == gap]
