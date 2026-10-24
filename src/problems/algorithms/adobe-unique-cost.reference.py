# Values only ever go up, so sweep them from small to large. At level 1 every
# step costs the same, so it does not matter which copy moves: each value just
# goes to the first free slot at or above it. At level 2 it does matter. When
# several elements are waiting for the same slot, the one that is most
# expensive to move takes it, and everyone else moves up one step and pays for
# it. A max heap of the waiting costs, plus their running sum, does that in
# O(n log n) without ever walking the gaps between values.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def minIncrementForUnique(self, nums: List[int]) -> int:
        moves = 0
        next_free = None
        for value in sorted(nums):
            if next_free is not None and value < next_free:
                moves += next_free - value
                value = next_free
            next_free = value + 1
        return moves

    # ---- level 2 ----------------------------------------------------------
    def minCostToMakeUnique(self, nums: List[int], costs: List[int]) -> int:
        items = sorted(zip(nums, costs))
        waiting = []          # max heap of the costs of elements without a slot
        waiting_cost = 0      # sum of those costs: the price of one more step
        total = 0
        i, n = 0, len(items)
        slot = 0
        while i < n or waiting:
            if not waiting:
                # Nobody is waiting, so jump straight to the next value.
                slot = items[i][0]
            while i < n and items[i][0] == slot:
                heappush(waiting, -items[i][1])
                waiting_cost += items[i][1]
                i += 1
            # The most expensive waiting element stays at this slot.
            waiting_cost += heappop(waiting)
            # Everyone still waiting moves up one value.
            total += waiting_cost
            slot += 1
        return total
