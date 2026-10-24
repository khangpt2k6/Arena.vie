# Both levels add to a contiguous segment, and both reduce to the gaps
# between neighbours. An operation on [l, r] only changes two of those gaps,
# so the answer is a sum over the gaps in one pass.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def minPowerAdded(self, power: List[int]) -> int:
        # Every drop power[i - 1] > power[i] has to be paid for once. Adding
        # x to the whole suffix from i closes that drop and opens no other.
        total = 0
        for i in range(1, len(power)):
            if power[i] < power[i - 1]:
                total += power[i - 1] - power[i]
        return total

    # ---- level 2 ----------------------------------------------------------
    def minUpgradeRounds(self, target: List[int]) -> int:
        # Each rise over the previous server needs that many new rounds that
        # start here. A fall needs none: rounds that already cover the
        # previous server can stop early.
        rounds = 0
        previous = 0
        for value in target:
            if value > previous:
                rounds += value - previous
            previous = value
        return rounds
