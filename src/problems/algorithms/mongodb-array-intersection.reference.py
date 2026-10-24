# Three intersections: the distinct values two arrays share, the same with
# repeats counted, then the values every one of k sorted lists holds. The first
# two are one hash pass each; the last walks k cursors forward together.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def intersection(self, nums1: List[int], nums2: List[int]) -> List[int]:
        # Hash the smaller array so the set costs O(min(m, n)) space.
        if len(nums1) > len(nums2):
            nums1, nums2 = nums2, nums1
        small = set(nums1)
        found = []
        for value in nums2:
            if value in small:
                found.append(value)
                small.discard(value)  # report each value once
        return found

    # ---- level 2 ----------------------------------------------------------
    def intersect(self, nums1: List[int], nums2: List[int]) -> List[int]:
        # Count the smaller array, then spend one count per match.
        if len(nums1) > len(nums2):
            nums1, nums2 = nums2, nums1
        left = Counter(nums1)
        found = []
        for value in nums2:
            if left[value] > 0:
                found.append(value)
                left[value] -= 1
        return found

    # ---- level 3 ----------------------------------------------------------
    def intersectSorted(self, lists: List[List[int]]) -> List[int]:
        # One cursor per list. The largest value under any cursor is the
        # smallest candidate left, so every other cursor skips up to it. When
        # all of them land on it, it is in every list.
        if not lists or any(not values for values in lists):
            return []
        cursors = [0] * len(lists)
        found = []
        while True:
            target = max(values[at] for values, at in zip(lists, cursors))
            agreed = True
            for i, values in enumerate(lists):
                at = cursors[i]
                while at < len(values) and values[at] < target:
                    at += 1
                if at == len(values):
                    return found
                cursors[i] = at
                if values[at] != target:
                    agreed = False
            if agreed:
                found.append(target)
                # Step every cursor past the value, duplicates included.
                for i, values in enumerate(lists):
                    at = cursors[i]
                    while at < len(values) and values[at] == target:
                        at += 1
                    if at == len(values):
                        return found
                    cursors[i] = at
