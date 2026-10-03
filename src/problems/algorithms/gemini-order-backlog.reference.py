# A limit order book for one pair, LeetCode 1801. Resting bids sit in a max
# heap and resting asks in a min heap, so the best price on the other side is
# always on top. An incoming order eats from the top while prices cross, a
# whole resting order or part of one at a time, and any rest of it joins its
# own side of the book.

MOD = 10**9 + 7
BUY, SELL = 0, 1


class Solution:
    def backlogAfter(self, orders: List[List[int]]) -> int:
        bids = []  # [-price, amount], best (highest) bid on top
        asks = []  # [price, amount], best (lowest) ask on top
        for price, amount, side in orders:
            if side == BUY:
                while amount and asks and asks[0][0] <= price:
                    filled = min(amount, asks[0][1])
                    amount -= filled
                    asks[0][1] -= filled
                    if asks[0][1] == 0:
                        heapq.heappop(asks)
                if amount:
                    heapq.heappush(bids, [-price, amount])
            else:
                while amount and bids and -bids[0][0] >= price:
                    filled = min(amount, bids[0][1])
                    amount -= filled
                    bids[0][1] -= filled
                    if bids[0][1] == 0:
                        heapq.heappop(bids)
                if amount:
                    heapq.heappush(asks, [price, amount])
        # Only the top entry's amount is ever changed, and only downwards,
        # which keeps it no larger than its children, so the heaps stay valid.
        return (sum(a for _, a in bids) + sum(a for _, a in asks)) % MOD
