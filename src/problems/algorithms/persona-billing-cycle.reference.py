# Dates become date objects once. A fixed cycle is one distinct gap in days.
# A monthly or yearly cycle cannot be a gap, because months and years differ
# in length, so it is checked on the calendar instead: consecutive months (or
# years), and every charge on its anchor day, or on the last day of a month
# too short to have it. The anchor is the largest day of month among the
# charges. A statement is grouped by merchant first, then each group is
# classified with the same function.
import calendar
from datetime import date, timedelta
from typing import Dict, List, Tuple

FIXED = {7: "weekly", 14: "biweekly"}


def _parse(text: str) -> date:
    return date.fromisoformat(text)


def _month_length(year: int, month: int) -> int:
    return calendar.monthrange(year, month)[1]


def _on_anchor(day: date, anchor: int) -> bool:
    return day.day == min(anchor, _month_length(day.year, day.month))


def _classify(days: List[date]) -> Tuple[str, int]:
    """The cycle name and the anchor day ("none" when there is no cycle)."""
    pairs = list(zip(days, days[1:]))
    gaps = {(b - a).days for a, b in pairs}
    if len(gaps) == 1:
        gap = next(iter(gaps))
        if gap in FIXED:
            return FIXED[gap], 0
    anchor = max(day.day for day in days)
    if not all(_on_anchor(day, anchor) for day in days):
        return "none", 0
    if all((b.year * 12 + b.month) - (a.year * 12 + a.month) == 1 for a, b in pairs):
        return "monthly", anchor
    if all(b.year - a.year == 1 and b.month == a.month for a, b in pairs):
        return "yearly", anchor
    return "none", 0


def _next(last: date, cycle: str, anchor: int) -> date:
    if cycle == "weekly":
        return last + timedelta(days=7)
    if cycle == "biweekly":
        return last + timedelta(days=14)
    if cycle == "monthly":
        year, month = (last.year + 1, 1) if last.month == 12 else (last.year, last.month + 1)
    else:
        year, month = last.year + 1, last.month
    return date(year, month, min(anchor, _month_length(year, month)))


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def cycleDays(self, dates: List[str]) -> int:
        days = [_parse(text) for text in dates]
        gaps = {(b - a).days for a, b in zip(days, days[1:])}
        return gaps.pop() if len(gaps) == 1 else -1

    # ---- level 2 ----------------------------------------------------------
    def billingCycle(self, dates: List[str]) -> str:
        return _classify([_parse(text) for text in dates])[0]

    # ---- level 3 ----------------------------------------------------------
    def recurringCharges(self, transactions: List[List[str]]) -> List[List[str]]:
        groups: Dict[str, List[Tuple[date, str]]] = {}
        for when, merchant, amount in transactions:
            groups.setdefault(merchant, []).append((_parse(when), amount))
        found: List[List[str]] = []
        for merchant in sorted(groups):
            charges = sorted(groups[merchant])
            if len(charges) < 3 or len({amount for _, amount in charges}) != 1:
                continue
            days = [day for day, _ in charges]
            if any(a == b for a, b in zip(days, days[1:])):
                continue
            cycle, anchor = _classify(days)
            if cycle != "none":
                found.append([merchant, cycle, _next(days[-1], cycle, anchor).isoformat()])
        return found
