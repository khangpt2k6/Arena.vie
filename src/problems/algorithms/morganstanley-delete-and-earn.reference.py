# House Robber with two running totals, then Delete and Earn, which is the
# same DP run over the values instead of the positions, then the same street
# bent into a circle, which is the row DP run twice.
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

    # ---- level 3 ----------------------------------------------------------
    def robCircle(self, nums: List[int]) -> int:
        # The first and last houses are neighbours now, so at least one of
        # them is skipped. Solve the row without the last house and the row
        # without the first, and keep the better one.
        if len(nums) == 1:
            return nums[0]
        return max(self.rob(nums[:-1]), self.rob(nums[1:]))
