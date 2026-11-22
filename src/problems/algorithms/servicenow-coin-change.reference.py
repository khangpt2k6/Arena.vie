# Coin change three ways, all bottom-up so a large amount never recurses:
# the fewest packs, the number of combinations, and one fewest-pack purchase
# rebuilt from the same table the first level fills. Then Target Sum, which
# becomes the combination count with each number used at most once.


def _fewest_table(coins, amount):
    # best[a] = fewest packs that make exactly a, or amount + 1 if none do.
    unreachable = amount + 1
    best = [0] + [unreachable] * amount
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a and best[a - c] + 1 < best[a]:
                best[a] = best[a - c] + 1
    return best


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def coinChange(self, coins: List[int], amount: int) -> int:
        best = _fewest_table(coins, amount)
        return best[amount] if best[amount] <= amount else -1

    # ---- level 2 ----------------------------------------------------------
    def countWays(self, coins: List[int], amount: int) -> int:
        # Coins in the outer loop: each combination is counted once, in the
        # order the coins are listed, so 1 + 2 and 2 + 1 are the same.
        ways = [1] + [0] * amount
        for c in coins:
            for a in range(c, amount + 1):
                ways[a] += ways[a - c]
        return ways[amount]

    # ---- level 3 ----------------------------------------------------------
    def fewestPacks(self, coins: List[int], amount: int) -> List[int]:
        best = _fewest_table(coins, amount)
        if best[amount] > amount:
            return []
        # Take the largest pack that keeps the count optimal, every time. The
        # first pack is then the largest any optimal purchase can start with,
        # and the rest follows by the same argument on what is left.
        largest_first = sorted(coins, reverse=True)
        packs = []
        left = amount
        while left > 0:
            for c in largest_first:
                if c <= left and best[left - c] == best[left] - 1:
                    packs.append(c)
                    left -= c
                    break
        return packs

    # ---- level 4 ----------------------------------------------------------
    def findTargetSumWays(self, nums: List[int], target: int) -> int:
        # Plus signs on a set P, minus on the rest N: P - N = target and
        # P + N = total, so P = (total + target) / 2. Count the subsets that
        # add up to that.
        total = sum(nums)
        if abs(target) > total or (total + target) % 2:
            return 0
        goal = (total + target) // 2
        ways = [1] + [0] * goal
        for x in nums:
            # Downward, so each number is used at most once. A 0 doubles
            # every count: +0 and -0 are two different choices.
            for s in range(goal, x - 1, -1):
                ways[s] += ways[s - x]
        return ways[goal]
