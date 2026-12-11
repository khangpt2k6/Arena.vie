# Total of several stocks' prices on every day that appears anywhere, where
# a stock with no price that day keeps its last one (or its first one, on
# days before it has any).
from typing import List


class Solution:
    def dailyTotals(self, priceLists: List[List[list]]) -> List[list]:
        days = sorted({day for records in priceLists for day, _ in records}, key=self.calendar_order)
        totals = [0] * len(days)
        for records in priceLists:
            for index, price in enumerate(self.filled(records, days)):
                totals[index] += price
        return [[day, total] for day, total in zip(days, totals)]

    def calendar_order(self, day: str) -> tuple:
        # "10/2" sorts after "9/30" as numbers, not as text.
        month, date = day.split("/")
        return (int(month), int(date))

    def filled(self, records: List[list], days: List[str]) -> List[int]:
        # One stock's price on every day in days. Both lists are in calendar
        # order, so one pointer walks the records as the days go by.
        prices = []
        current = records[0][1]  # stands in on days before the first record
        upcoming = 0
        for day in days:
            if upcoming < len(records) and records[upcoming][0] == day:
                current = records[upcoming][1]
                upcoming += 1
            prices.append(current)
        return prices
