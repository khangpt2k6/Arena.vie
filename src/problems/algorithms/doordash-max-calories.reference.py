# Knapsack over cents. Prices arrive as dollars in floating point, so the
# first job is to turn every amount into a whole number of cents, rounding
# rather than truncating: 1.15 * 100 is 114.99999999999999 in floating point.


def _cents(dollars):
    return int(round(dollars * 100))


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def maxCalories(self, calories: List[int], prices: List[float], budget: float) -> int:
        # best[b] = most calories for at most b cents, using the items seen so
        # far, each at most once. Walking b downwards keeps an item from being
        # counted twice in the same pass.
        cap = _cents(budget)
        best = [0] * (cap + 1)
        for cal, price in zip(calories, prices):
            cost = _cents(price)
            for b in range(cap, cost - 1, -1):
                if best[b - cost] + cal > best[b]:
                    best[b] = best[b - cost] + cal
        return best[cap]

    # ---- level 2 ----------------------------------------------------------
    def maxCaloriesUnlimited(self, calories: List[int], prices: List[float], budget: float) -> int:
        # The same table, walked upwards: best[b - cost] may already hold this
        # item, which is exactly what buying another copy means.
        cap = _cents(budget)
        best = [0] * (cap + 1)
        for cal, price in zip(calories, prices):
            cost = _cents(price)
            for b in range(cost, cap + 1):
                if best[b - cost] + cal > best[b]:
                    best[b] = best[b - cost] + cal
        return best[cap]
