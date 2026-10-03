# Most profit from any number of round trips with a fee per trip, LeetCode
# 714. Two running values are enough: the best cash at the end of the day
# holding nothing, and the best cash holding one unit.


class Solution:
    def maxProfit(self, prices: List[int], fee: int) -> int:
        flat = 0  # best cash so far with no position open
        holding = -prices[0]  # best cash so far with one unit held
        for price in prices[1:]:
            # Selling today pays the fee once for the whole round trip.
            flat = max(flat, holding + price - fee)
            holding = max(holding, flat - price)
        return flat
