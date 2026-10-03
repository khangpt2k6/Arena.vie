# Split a queue of settlements into `days` contiguous batches so the largest
# daily total is as small as possible, LeetCode 410. Binary search the answer:
# for a daily cap, a greedy pass says how many days that cap needs, and that
# count only goes down as the cap goes up.


class Solution:
    def minPeakDay(self, amounts: List[int], days: int) -> int:
        def days_needed(cap):
            used, today = 1, 0
            for amount in amounts:
                if today + amount > cap:
                    used += 1
                    today = 0
                today += amount
            return used

        # The cap can never be below the largest single settlement, and the
        # whole queue in one day is always enough.
        low, high = max(amounts), sum(amounts)
        while low < high:
            mid = (low + high) // 2
            if days_needed(mid) <= days:
                high = mid
            else:
                low = mid + 1
        return low
