# Binary search on the answer. The hours needed only go down as the speed
# goes up, so the smallest speed that fits is the boundary of a sorted yes/no
# array over 1..max(orders), found in O(n log max) without building it.


class Solution:
    def minProcessingSpeed(self, orders: List[int], hours: int) -> int:
        # Every order takes at least one whole hour, so fewer hours than
        # orders can never work, however fast you are.
        if hours < len(orders):
            return -1

        def fits(speed):
            # An order of x items takes ceil(x / speed) whole hours.
            return sum((x + speed - 1) // speed for x in orders) <= hours

        lo, hi = 1, max(orders)  # max(orders) always fits: one hour each
        while lo < hi:
            mid = (lo + hi) // 2
            if fits(mid):
                hi = mid
            else:
                lo = mid + 1
        return lo
