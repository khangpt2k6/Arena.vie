# Level 1 binary searches on pair alignment: before the single value every
# pair starts at an even index, after it every pair starts at an odd one.
# Level 2 uses the array as its own lookup table: value v belongs at index
# v - 1, and the first index that does not hold its value is the answer.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def singleNonDuplicate(self, nums: List[int]) -> int:
        low, high = 0, len(nums) - 1
        while low < high:
            mid = (low + high) // 2
            mid -= mid % 2  # the pair that should start here starts at an even index
            if nums[mid] == nums[mid + 1]:
                low = mid + 2  # still aligned, so the single value is further right
            else:
                high = mid  # alignment broke at mid or before it
        return nums[low]

    # ---- level 2 ----------------------------------------------------------
    def firstMissingPositive(self, nums: List[int]) -> int:
        # The answer is between 1 and n + 1, so only the values 1..n matter.
        # Each swap puts one value at its home for good, so there are at most
        # n swaps over the whole loop.
        n = len(nums)
        for i in range(n):
            while 1 <= nums[i] <= n and nums[nums[i] - 1] != nums[i]:
                home = nums[i] - 1
                nums[i], nums[home] = nums[home], nums[i]
        for i in range(n):
            if nums[i] != i + 1:
                return i + 1
        return n + 1
