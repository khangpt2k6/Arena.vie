# A lamp [l, r] lights a point p when l <= p <= r. So the lamps lighting p
# are the ones that started at or before p, minus the ones that ended before
# p. Sort the starts and the ends once, then each point is two binary searches.


class Solution:
    def litLamps(self, lamps: List[List[int]], points: List[int]) -> List[int]:
        starts = sorted(left for left, _ in lamps)
        ends = sorted(right for _, right in lamps)
        return [bisect_right(starts, p) - bisect_left(ends, p) for p in points]
