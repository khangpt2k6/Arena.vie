# A grocery coupon system in three parts: item coupons, then category coupons
# that stack under an 80% cap, then choosing coupons on a point budget.
# Every amount is whole cents and every percent is a whole number, so the
# savings stay exact integers until the one rounding step per item.
from typing import List

CAP = 8000  # the most one item can save, in hundredths of a percent
POINT_BUDGET = 20
POINT_COST = {"item": 2, "category": 5}


def round_half_even(numerator: int, denominator: int) -> int:
    # numerator / denominator to the nearest whole number, exact halves to even.
    quotient, remainder = divmod(numerator, denominator)
    if 2 * remainder > denominator:
        return quotient + 1
    if 2 * remainder == denominator and quotient % 2 == 1:
        return quotient + 1
    return quotient


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def applyDiscounts(self, items: List[dict], discounts: List[dict]) -> List[int]:
        percent_by_name = {discount["name"]: discount["percent_off"] for discount in discounts}
        subtotal = 0
        total_discount = 0
        for item in items:
            percent = percent_by_name.get(item["name"], 0)
            subtotal += item["price"]
            total_discount += round_half_even(item["price"] * percent, 100)
        return [subtotal, total_discount, subtotal - total_discount]

    # ---- level 2 ----------------------------------------------------------
    def applyStackedDiscounts(self, items: List[dict], discounts: List[dict]) -> List[int]:
        by_item = self.percents(discounts, "item")
        by_category = self.percents(discounts, "category")
        subtotal = 0
        total_discount = 0
        for item in items:
            subtotal += item["price"]
            total_discount += self.saving(item, by_item, by_category)
        return [subtotal, total_discount, subtotal - total_discount]

    def percents(self, discounts: List[dict], kind: str) -> dict:
        return {d["name"]: d["percent_off"] for d in discounts if d["type"] == kind}

    def saving(self, item: dict, by_item: dict, by_category: dict) -> int:
        # What is left after both coupons is (100 - a)% of (100 - b)% of the price.
        kept = (100 - by_item.get(item["name"], 0)) * (100 - by_category.get(item["category"], 0))
        off = min(10000 - kept, CAP)
        return round_half_even(item["price"] * off, 10000)

    # ---- level 3 ----------------------------------------------------------
    def optimizeDiscounts(self, items: List[dict], discounts: List[dict]) -> List[int]:
        best_saving = 0
        best_points = 0
        for chosen, points in self.affordable_subsets(discounts):
            saving = self.applyStackedDiscounts(items, chosen)[1]
            if saving > best_saving or (saving == best_saving and points < best_points):
                best_saving, best_points = saving, points
        return [best_saving, best_points]

    def affordable_subsets(self, discounts: List[dict]) -> List[tuple]:
        # Every set of coupons that fits the budget, with its point cost. Each
        # coupon doubles the list, minus the sets it would push over budget.
        subsets = [([], 0)]
        for discount in discounts:
            cost = POINT_COST[discount["type"]]
            subsets += [
                (chosen + [discount], points + cost)
                for chosen, points in subsets
                if points + cost <= POINT_BUDGET
            ]
        return subsets
