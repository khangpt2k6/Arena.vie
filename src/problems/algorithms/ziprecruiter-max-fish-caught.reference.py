# Greedy over both lists sorted ascending: each fish, smallest first, takes
# the smallest bait that still has a use left, if that bait is small enough.
# A bait too big for this fish may still fit a bigger one later, so it
# waits; a fish that even the smallest bait left does not fit is skipped.

USES_PER_BAIT = 3


class Solution:
    def maxFishCaught(self, fish: List[int], baits: List[int]) -> int:
        baits = sorted(baits)
        caught = 0
        bait = 0
        uses_left = USES_PER_BAIT
        for size in sorted(fish):
            if bait < len(baits) and baits[bait] < size:
                caught += 1
                uses_left -= 1
                if uses_left == 0:
                    bait += 1
                    uses_left = USES_PER_BAIT
        return caught
