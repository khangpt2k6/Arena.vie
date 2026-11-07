# House Robber with two running totals, then Delete and Earn, which is the
# same DP run over the values instead of the positions.
from typing import List


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def rob(self, nums: List[int]) -> int:
        # skip: best total that leaves the previous house alone.
        # take: best total so far, the previous house possibly taken.
        skip, take = 0, 0
        for x in nums:
            skip, take = take, max(take, skip + x)
        return take

    # ---- level 2 ----------------------------------------------------------
    def deleteAndEarn(self, nums: List[int]) -> int:
        # Taking a value once means taking every copy of it, and it rules out
        # its two neighbours: house robber over the values 0..max.
        top = max(nums)
        earn = [0] * (top + 1)
        for x in nums:
            earn[x] += x
        return self.rob(earn)
