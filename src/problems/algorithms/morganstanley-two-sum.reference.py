# Two Sum with one hash map pass, then 3Sum by sorting and walking two
# pointers inward for every first number, then 4Sum with two fixed numbers.
from typing import List


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def twoSum(self, nums: List[int], target: int) -> List[int]:
        # For each number, the partner it needs may already have been seen.
        seen = {}
        for i, x in enumerate(nums):
            j = seen.get(target - x)
            if j is not None:
                return [j, i]
            seen[x] = i
        return []

    # ---- level 2 ----------------------------------------------------------
    def threeSum(self, nums: List[int]) -> List[List[int]]:
        nums = sorted(nums)
        found = []
        for i in range(len(nums) - 2):
            if nums[i] > 0:
                break  # the three smallest left are all positive
            if i > 0 and nums[i] == nums[i - 1]:
                continue  # same first number, same triplets
            found.extend(self.pairs_after(nums, i))
        return found

    def pairs_after(self, nums: List[int], i: int) -> List[List[int]]:
        # Every distinct pair right of i that cancels nums[i], by two pointers.
        pairs = []
        lo, hi = i + 1, len(nums) - 1
        while lo < hi:
            total = nums[i] + nums[lo] + nums[hi]
            if total < 0:
                lo += 1
                continue
            if total > 0:
                hi -= 1
                continue
            pairs.append([nums[i], nums[lo], nums[hi]])
            lo += 1
            hi -= 1
            # Skip copies so the same pair is not reported twice.
            while lo < hi and nums[lo] == nums[lo - 1]:
                lo += 1
        return pairs

    # ---- level 3 ----------------------------------------------------------
    def fourSum(self, nums: List[int], target: int) -> List[List[int]]:
        nums = sorted(nums)
        found = []
        for i in range(len(nums) - 3):
            if i > 0 and nums[i] == nums[i - 1]:
                continue  # same first number, same quadruplets
            for j in range(i + 1, len(nums) - 2):
                if j > i + 1 and nums[j] == nums[j - 1]:
                    continue  # same second number under the same first
                rest = target - nums[i] - nums[j]
                for c, d in self.pairs_summing(nums, j + 1, rest):
                    found.append([nums[i], nums[j], c, d])
        return found

    def pairs_summing(self, nums: List[int], lo: int, goal: int) -> List[List[int]]:
        # Every distinct pair of values in nums[lo:] that adds up to goal.
        pairs = []
        hi = len(nums) - 1
        while lo < hi:
            total = nums[lo] + nums[hi]
            if total < goal:
                lo += 1
                continue
            if total > goal:
                hi -= 1
                continue
            pairs.append([nums[lo], nums[hi]])
            lo += 1
            hi -= 1
            while lo < hi and nums[lo] == nums[lo - 1]:
                lo += 1
        return pairs
