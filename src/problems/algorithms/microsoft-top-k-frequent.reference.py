# Level 1 counts once and walks the counts from the top down, so it never
# sorts all n numbers. The stream keeps its leader current on every add:
# counts only go up by one, so only the word just added can take the lead.
from collections import Counter
from heapq import nsmallest
from typing import Dict, List


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def topKFrequent(self, nums: List[int], k: int) -> List[int]:
        counts = Counter(nums)
        # buckets[c] holds every value seen exactly c times.
        buckets: List[List[int]] = [[] for _ in range(len(nums) + 1)]
        for value, count in counts.items():
            buckets[count].append(value)
        result: List[int] = []
        for count in range(len(nums), 0, -1):
            # Equal counts go smallest value first.
            for value in sorted(buckets[count]):
                result.append(value)
                if len(result) == k:
                    return result
        return result


# ---- level 2 ----------------------------------------------------------
class WordStream:

    def __init__(self):
        self._counts: Dict[str, int] = {}
        # "" while the stream is empty. Words are never empty, so it is free.
        self._leader = ""

    def _ahead(self, a: str, b: str) -> bool:
        """True when a ranks above b: more often, or as often and smaller."""
        if b == "":
            return True
        count_a, count_b = self._counts[a], self._counts[b]
        return count_a > count_b or (count_a == count_b and a < b)


    def add(self, word: str) -> int:
        count = self._counts.get(word, 0) + 1
        self._counts[word] = count
        # Every other count stayed put, so the leader can only change to word.
        if self._ahead(word, self._leader):
            self._leader = word
        return count

    def leader(self) -> str:
        return self._leader

    # ---- level 3 ----------------------------------------------------------
    def topK(self, k: int) -> List[str]:
        # A heap of size k over the distinct words: O(d log k), not O(d log d).
        counts = self._counts
        return nsmallest(k, counts, key=lambda word: (-counts[word], word))
