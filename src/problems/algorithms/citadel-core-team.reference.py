# Try every employee as the core. The team is then everyone whose hours
# overlap the core's, and the only people left out are the ones who went home
# before the core arrived and the ones who arrive after the core has left.
# Nobody is in both groups, so with the start times and the end times sorted
# once, two binary searches count them for each core.
from bisect import bisect_left, bisect_right
from typing import List


class Solution:
    def maxTeamSize(self, startTime: List[int], endTime: List[int]) -> int:
        starts = sorted(startTime)
        ends = sorted(endTime)
        people = len(starts)
        best = 0
        for start, end in zip(startTime, endTime):
            left_before = bisect_left(ends, start)            # end < start
            arrive_after = people - bisect_right(starts, end)  # start > end
            best = max(best, people - left_before - arrive_after)
        return best
