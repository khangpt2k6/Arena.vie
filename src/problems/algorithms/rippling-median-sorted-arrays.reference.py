# Level 1 is LeetCode 4. Binary search a cut in the shorter array; the cut in
# the longer one follows, so the left halves together hold half of all the
# numbers. The cut is right when every number on the left is at most every
# number on the right.
#
# Level 2 has k arrays, where one cut no longer fixes the others. Binary
# search the value instead: the k-th smallest is the least x that at least k
# numbers are at most, and bisect counts those in each array.

LOW, HIGH = -10**6, 10**6


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def findMedianSortedArrays(self, nums1: List[int], nums2: List[int]) -> float:
        if len(nums1) > len(nums2):
            nums1, nums2 = nums2, nums1
        m, n = len(nums1), len(nums2)
        half = (m + n + 1) // 2  # the left side gets the extra one when odd
        lo, hi = 0, m
        while lo <= hi:
            i = (lo + hi) // 2  # how many of nums1 go left
            j = half - i  # how many of nums2 go left
            # An empty side is an infinity, so it never decides a comparison.
            left1 = nums1[i - 1] if i > 0 else float('-inf')
            right1 = nums1[i] if i < m else float('inf')
            left2 = nums2[j - 1] if j > 0 else float('-inf')
            right2 = nums2[j] if j < n else float('inf')
            if left1 > right2:
                hi = i - 1  # took too many from nums1
            elif left2 > right1:
                lo = i + 1  # took too few from nums1
            else:
                if (m + n) % 2:
                    return float(max(left1, left2))
                return (max(left1, left2) + min(right1, right2)) / 2
        raise ValueError('inputs are not sorted')

    # ---- level 2 ----------------------------------------------------------
    def findMedianSortedLists(self, lists: List[List[int]]) -> float:
        total = sum(len(nums) for nums in lists)

        def kth(k):
            # The least value with at least k numbers at or below it.
            lo, hi = LOW, HIGH
            while lo < hi:
                mid = (lo + hi) // 2
                if sum(bisect.bisect_right(nums, mid) for nums in lists) >= k:
                    hi = mid
                else:
                    lo = mid + 1
            return lo

        if total % 2:
            return float(kth(total // 2 + 1))
        return (kth(total // 2) + kth(total // 2 + 1)) / 2
