# Pick exactly k items and score the smaller of the two shop totals. Ranking
# the items one by one fails (two items that each cover the other's weak shop
# beat one item that is decent at both), so this is a small knapsack: for
# every count of items and every first shop total, keep the best second shop
# total. Values are at most 50, so the totals stay small.

UNREACHED = -10 ** 6


class Solution:
    def findMaxMinValueUsingKElements(self, shop1: List[int], shop2: List[int], k: int) -> int:
        top = max(shop1)
        # best[c][s]: the largest shop2 total over picks of c items whose
        # shop1 total is exactly s. A pick of c items reaches at most top * c.
        best = [[0]] + [[UNREACHED] * (top * c + 1) for c in range(1, k + 1)]
        for i, (a, b) in enumerate(zip(shop1, shop2)):
            # Largest count first, so this item joins a pick at most once.
            for c in range(min(i + 1, k), 0, -1):
                self.addItem(best[c - 1], best[c], a, b)
        return max(min(s, t) for s, t in enumerate(best[k]) if t >= 0)

    def addItem(self, fewer: List[int], more: List[int], a: int, b: int) -> None:
        # Every pick of one item fewer, plus this item, is a pick in `more`.
        # One slice at a time keeps the inner loop out of Python bytecode.
        end = a + len(fewer)
        more[a:end] = map(max, more[a:end], [t + b for t in fewer])
