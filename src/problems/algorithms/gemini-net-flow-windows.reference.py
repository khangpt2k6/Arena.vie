# Count contiguous windows of a ledger whose deltas sum to k, LeetCode 560.
# A window from i to j sums to prefix[j + 1] - prefix[i], so at each j the
# question is how many earlier prefixes equal prefix[j + 1] - k. A counter of
# the prefixes seen so far answers that in one lookup.


class Solution:
    def countWindows(self, deltas: List[int], k: int) -> int:
        seen = {0: 1}  # the empty prefix, so a window starting at 0 counts
        running = 0
        windows = 0
        for delta in deltas:
            running += delta
            windows += seen.get(running - k, 0)
            seen[running] = seen.get(running, 0) + 1
        return windows
