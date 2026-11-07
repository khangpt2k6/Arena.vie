# Two members of the longest increasing subsequence family: a weighted one
# with an O(n^2) DP, then the plain one at every prefix with patience sorting.
from bisect import bisect_right
from typing import List


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def bestTeamScore(self, scores: List[int], ages: List[int]) -> int:
        # Sorted by age, then score, a team is valid exactly when its scores
        # never go down: the best total of a non-decreasing subsequence.
        players = sorted(zip(ages, scores))
        best = [0] * len(players)
        for i, (_, score) in enumerate(players):
            best[i] = score
            for j in range(i):
                if players[j][1] <= score and best[j] + score > best[i]:
                    best[i] = best[j] + score
        return max(best)

    # ---- level 2 ----------------------------------------------------------
    def longestObstacleCourseAtEachPosition(self, obstacles: List[int]) -> List[int]:
        # tails[k] is the smallest last height of a course of length k + 1.
        tails = []
        answer = []
        for h in obstacles:
            k = bisect_right(tails, h)  # equal heights may follow each other
            if k == len(tails):
                tails.append(h)
            else:
                tails[k] = h
            answer.append(k + 1)
        return answer
