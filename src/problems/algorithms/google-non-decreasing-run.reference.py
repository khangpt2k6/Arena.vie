# Two arrays do all the work: ends[i] is the longest non-decreasing run that
# ends at i, starts[i] the longest one that starts at i. Changing or deleting
# nums[i] can only join the run that ends at i - 1 to the one that starts at
# i + 1, so each position is checked in O(1).


def runs(nums):
    n = len(nums)
    ends = [1] * n
    for i in range(1, n):
        if nums[i - 1] <= nums[i]:
            ends[i] = ends[i - 1] + 1
    starts = [1] * n
    for i in range(n - 2, -1, -1):
        if nums[i] <= nums[i + 1]:
            starts[i] = starts[i + 1] + 1
    return ends, starts


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def longestRun(self, nums: List[int]) -> int:
        best = run = 1
        for i in range(1, len(nums)):
            run = run + 1 if nums[i - 1] <= nums[i] else 1
            best = max(best, run)
        return best

    # ---- level 2 ----------------------------------------------------------
    def longestRunOneChange(self, nums: List[int]) -> int:
        n = len(nums)
        if n <= 2:
            return n
        ends, starts = runs(nums)
        best = max(1 + starts[1], ends[n - 2] + 1)  # change the first or the last
        for i in range(1, n - 1):
            if nums[i - 1] <= nums[i + 1]:
                # nums[i] can become nums[i - 1], which fits between both runs.
                best = max(best, ends[i - 1] + 1 + starts[i + 1])
            else:
                best = max(best, ends[i - 1] + 1, 1 + starts[i + 1])
        return best

    # ---- level 3 ----------------------------------------------------------
    def longestRunOneDelete(self, nums: List[int]) -> int:
        n = len(nums)
        ends, starts = runs(nums)
        best = max(ends)  # deleting nothing
        for i in range(1, n - 1):
            if nums[i - 1] <= nums[i + 1]:
                best = max(best, ends[i - 1] + starts[i + 1])
        return best
