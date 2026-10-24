# The cost only depends on when each code first shows up. Once a code is in,
# every later step pays for it, so the best order lets the codes in as late as
# possible: all copies of the most frequent code first, then the next most
# frequent, and so on. Code number j (counting from 1) is then paid for during
# its own block and every block after it, which adds up to sum of j * count_j
# over the codes sorted by count, largest first.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def minimumCost(self, logs: List[int]) -> int:
        counts = sorted(Counter(logs).values(), reverse=True)
        total = 0
        for position, count in enumerate(counts, start=1):
            # The position-th code to appear is counted once per log in its
            # block: the distinct count is exactly `position` there.
            total += position * count
        return total

    # ---- level 2 ----------------------------------------------------------
    def arrangeLogs(self, logs: List[int]) -> List[int]:
        # Blocks by count, largest first. Codes with the same count can go in
        # either order at the same cost, so the smaller code goes first: that
        # makes the order the lexicographically smallest of the cheapest ones.
        counts = Counter(logs)
        order = sorted(counts, key=lambda code: (-counts[code], code))
        result = []
        for code in order:
            result.extend([code] * counts[code])
        return result
