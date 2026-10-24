# Counting with hash maps. Level 1 counts products, level 2 counts the
# pairs inside each order, level 3 counts only the pairs that include one
# product. Every tie is broken by the ids themselves, so a sort key of
# (-count, id) does all the ranking.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def mostPurchased(self, orders: List[str]) -> str:
        counts = Counter()
        for order in orders:
            counts.update(order.split())
        return min(counts, key=lambda p: (-counts[p], p))

    # ---- level 2 ----------------------------------------------------------
    def mostFrequentPair(self, orders: List[str]) -> List[str]:
        counts = Counter()
        for order in orders:
            # Sorting first means every pair comes out as (smaller, larger).
            counts.update(combinations(sorted(order.split()), 2))
        if not counts:
            return []
        best = min(counts, key=lambda pair: (-counts[pair], pair))
        return list(best)

    # ---- level 3 ----------------------------------------------------------
    def boughtWith(self, orders: List[str], product: str, k: int) -> List[str]:
        counts = Counter()
        for order in orders:
            items = order.split()
            if product in items:
                counts.update(p for p in items if p != product)
        return sorted(counts, key=lambda p: (-counts[p], p))[:k]
