# Three versions of the stock question, each one pass over the prices: one
# trade, any number of trades, then at most k trades.
from typing import List


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def maxProfit(self, prices: List[int]) -> int:
        # The best sale on day i buys at the cheapest price seen before it.
        cheapest = prices[0]
        best = 0
        for price in prices:
            cheapest = min(cheapest, price)
            best = max(best, price - cheapest)
        return best

    # ---- level 2 ----------------------------------------------------------
    def maxProfitMany(self, prices: List[int]) -> int:
        # Any rise from a low to a high is the sum of the daily rises inside
        # it, so taking every daily rise collects all of them.
        return sum(max(0, b - a) for a, b in zip(prices, prices[1:]))

    # ---- level 3 ----------------------------------------------------------
    def maxProfitK(self, k: int, prices: List[int]) -> int:
        # With k at least half the days, the limit never binds: level 2.
        if 2 * k >= len(prices):
            return self.maxProfitMany(prices)
        # buy[j]: best cash holding a share, on the j-th buy.
        # sell[j]: best cash after the j-th sale.
        buy = [float("-inf")] * (k + 1)
        sell = [0] * (k + 1)
        for price in prices:
            for j in range(1, k + 1):
                buy[j] = max(buy[j], sell[j - 1] - price)
                sell[j] = max(sell[j], buy[j] + price)
        return sell[k]
