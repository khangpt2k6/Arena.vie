# Both levels slide a window along the input, and each end of the window
# only moves forward. Level 1 keeps the longest window that k changes can
# turn into one letter. Level 2 counts the windows with at most k distinct
# values twice, and subtracts.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def characterReplacement(self, s: str, k: int) -> int:
        counts = {}
        best = 0  # the most copies of one letter any window has held so far
        left = 0
        for right, letter in enumerate(s):
            counts[letter] = counts.get(letter, 0) + 1
            best = max(best, counts[letter])
            # Letters to change = window length - best. When that is over k,
            # slide the window instead of shrinking it: a shorter window can
            # never beat the length already reached.
            if right - left + 1 - best > k:
                counts[s[left]] -= 1
                left += 1
        return len(s) - left

    # ---- level 2 ----------------------------------------------------------
    def subarraysWithKDistinct(self, nums: List[int], k: int) -> int:
        # Exactly k = (at most k) - (at most k - 1).
        return self.atMostDistinct(nums, k) - self.atMostDistinct(nums, k - 1)

    def atMostDistinct(self, nums: List[int], k: int) -> int:
        # For each right end, the subarrays ending there with at most k
        # distinct values are the ones starting anywhere from left to right.
        counts = {}
        left = 0
        total = 0
        for right, value in enumerate(nums):
            counts[value] = counts.get(value, 0) + 1
            while len(counts) > k:
                counts[nums[left]] -= 1
                if counts[nums[left]] == 0:
                    del counts[nums[left]]
                left += 1
            total += right - left + 1
        return total
