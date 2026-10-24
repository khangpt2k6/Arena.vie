# Intervals three ways: merge an unsorted list, insert one interval into a
# list that is already merged, then find the bytes of a blob no write covered.
# The first is a sort and one pass; the other two are one pass each.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def merge(self, intervals: List[List[int]]) -> List[List[int]]:
        merged = []
        for start, end in sorted(intervals):
            # Sorted by start, so only the last merged interval can overlap.
            if merged and start <= merged[-1][1]:
                merged[-1][1] = max(merged[-1][1], end)
            else:
                merged.append([start, end])
        return merged

    # ---- level 2 ----------------------------------------------------------
    def insert(self, intervals: List[List[int]], newInterval: List[int]) -> List[List[int]]:
        # The list is sorted and disjoint: copy what ends before the new one,
        # swallow what overlaps it, copy what starts after it. No sort needed.
        start, end = newInterval
        result = []
        i, n = 0, len(intervals)
        while i < n and intervals[i][1] < start:
            result.append(list(intervals[i]))
            i += 1
        while i < n and intervals[i][0] <= end:
            start = min(start, intervals[i][0])
            end = max(end, intervals[i][1])
            i += 1
        result.append([start, end])
        while i < n:
            result.append(list(intervals[i]))
            i += 1
        return result

    # ---- level 3 ----------------------------------------------------------
    def missingRanges(self, ranges: List[List[int]], size: int) -> List[List[int]]:
        # Walk the writes by start and keep the first byte nothing has covered
        # yet. A write that starts past it leaves a gap. Never touches the
        # bytes themselves, so a 10^9 byte blob costs the same as a small one.
        gaps = []
        next_free = 0
        for start, end in sorted(ranges):
            if start > next_free:
                gaps.append([next_free, start - 1])
            next_free = max(next_free, end + 1)
        if next_free < size:
            gaps.append([next_free, size - 1])
        return gaps
