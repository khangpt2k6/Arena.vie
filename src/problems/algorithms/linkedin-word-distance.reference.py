# Shortest distance between two words in a list. Level 1 is one pass with the
# last position of each word. Level 2 answers many pairs, so it keeps every
# word's positions and merges two sorted lists per query. Level 3 lets both
# words be the same word.
from typing import List


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def shortestDistance(self, wordsDict: List[str], word1: str, word2: str) -> int:
        # The closest pair always involves the latest sighting of the other
        # word, so remembering the last index of each is enough.
        last1 = last2 = -1
        best = len(wordsDict)
        for index, word in enumerate(wordsDict):
            if word == word1:
                last1 = index
            elif word == word2:
                last2 = index
            else:
                continue
            if last1 >= 0 and last2 >= 0:
                best = min(best, abs(last1 - last2))
        return best


# ---- level 2 ----------------------------------------------------------
class WordDistance:

    def __init__(self, wordsDict: List[str]):
        # Positions come out sorted because the list is read left to right.
        self._positions = {}
        for index, word in enumerate(wordsDict):
            self._positions.setdefault(word, []).append(index)

    def shortest(self, word1: str, word2: str) -> int:
        if word1 == word2:
            # ---- level 3: the gap between two different occurrences ----
            spots = self._positions[word1]
            if len(spots) < 2:
                return -1
            return min(b - a for a, b in zip(spots, spots[1:]))
        first, second = self._positions[word1], self._positions[word2]
        # Merge walk: always advance the pointer at the smaller position, the
        # only one that can still get closer to the other list.
        i = j = 0
        best = float('inf')
        while i < len(first) and j < len(second):
            a, b = first[i], second[j]
            if a < b:
                best = min(best, b - a)
                i += 1
            else:
                best = min(best, a - b)
                j += 1
        return best
