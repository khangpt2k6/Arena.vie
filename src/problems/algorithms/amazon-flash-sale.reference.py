# Always sell from the supplier with the most stock left: that unit is the
# most expensive one on offer, and selling it never makes a later unit
# cheaper than it would otherwise be. Level 1 does that one unit at a time
# with a heap. Level 2 sells a whole price band at once.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def maxRevenue(self, supplierStock: List[int], orders: int) -> int:
        heap = [-stock for stock in supplierStock]
        heapq.heapify(heap)
        revenue = 0
        for _ in range(orders):
            top = -heap[0]
            revenue += top
            heapq.heapreplace(heap, -(top - 1))
        return revenue

    # ---- level 2 ----------------------------------------------------------
    def maxRevenueAtScale(self, supplierStock: List[int], orders: int) -> int:
        # Sorted high to low, the first `width` suppliers share the current
        # top price. Bring all of them down to the next supplier's level in
        # one step, or, if the orders run out first, sell whole rows of
        # `width` units and then a partial row.
        stock = sorted(supplierStock, reverse=True) + [0]
        revenue = 0
        for i in range(len(stock) - 1):
            width = i + 1
            top, below = stock[i], stock[i + 1]
            if top == below:
                continue
            units = width * (top - below)
            if units <= orders:
                revenue += units * (top + below + 1) // 2
                orders -= units
            else:
                rows, extra = divmod(orders, width)
                low = top - rows
                revenue += width * rows * (top + low + 1) // 2
                revenue += extra * low
                orders = 0
            if orders == 0:
                break
        return revenue
