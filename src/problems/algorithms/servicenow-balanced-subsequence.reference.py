# Give every index the key nums[i] - i. The level 1 rule (values grow exactly
# as fast as the indices) means all picks share one key, so they fall into
# groups. The level 2 rule only asks the key never to drop along the picks:
# a weighted longest non-decreasing subsequence, with a Fenwick tree over the
# sorted keys for "best total so far with a key up to mine".
#
# Both levels share one shortcut. Removing a pick keeps the rest balanced, so
# when some value is positive the best answer uses positive values only, and
# when none is, it is the largest value alone.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def maxSumOfBalancedSubsequence(self, nums: List[int]) -> int:
        top = max(nums)
        if top <= 0:
            return top
        total = {}
        for i, x in enumerate(nums):
            if x > 0:
                total[x - i] = total.get(x - i, 0) + x
        return max(total.values())

    # ---- level 2 ----------------------------------------------------------
    def maxBalancedSubsequenceSum(self, nums: List[int]) -> int:
        top = max(nums)
        if top <= 0:
            return top
        keys = sorted({x - i for i, x in enumerate(nums) if x > 0})
        rank = {key: r + 1 for r, key in enumerate(keys)}
        tree = [0] * (len(keys) + 1)
        best = 0
        for i, x in enumerate(nums):
            if x > 0:
                r = rank[x - i]
                total = x + self.bestUpTo(tree, r)
                self.raiseFrom(tree, r, total)
                best = max(best, total)
        return best

    def bestUpTo(self, tree: List[int], r: int) -> int:
        # Largest total ending at a key ranked r or lower (0 if none yet).
        found = 0
        while r > 0:
            found = max(found, tree[r])
            r -= r & -r
        return found

    def raiseFrom(self, tree: List[int], r: int, total: int) -> None:
        # Every Fenwick range that covers rank r now holds at least total.
        while r < len(tree):
            tree[r] = max(tree[r], total)
            r += r & -r
