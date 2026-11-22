# Level 1 is Kadane's scan: the best run ending at each index either extends
# the best run ending one step back or starts over. Level 2 carries a second
# total next to it, the best run ending here that has used its one deletion.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def maxSubArray(self, arr: List[int]) -> int:
        best = ending = arr[0]
        for x in arr[1:]:
            ending = max(x, ending + x)
            best = max(best, ending)
        return best

    # ---- level 2 ----------------------------------------------------------
    def maximumSum(self, arr: List[int]) -> int:
        # kept: best run ending here, nothing deleted.
        # dropped: best run ending here, one element deleted. Its first value,
        # 0, is "arr[0] deleted", which leaves nothing, so it is not compared
        # with best until a later element has joined it.
        kept = best = arr[0]
        dropped = 0
        for x in arr[1:]:
            # Read kept before it moves: deleting x leaves the run before it.
            dropped = max(dropped + x, kept)
            kept = max(kept + x, x)
            best = max(best, kept, dropped)
        return best
