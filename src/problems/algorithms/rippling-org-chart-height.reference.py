# Level 1 is a breadth first walk from the CEO: the last level it reaches is
# the height. Level 2 works bottom up over the same order. Each employee
# learns how many levels its kept subtree spans; when that reaches h - 1 it
# is promoted, since a direct report of the CEO starts at level 2 and can
# hold exactly h - 1 levels. Promoting the highest such employee covers the
# most below it, which is why the greedy is optimal.
# Iterative throughout: a chain of 10^4 employees is far past Python's
# recursion limit.


def _walk(n, managers, reportees):
    """Every employee in breadth first order from the CEO, with its manager."""
    reports = [[] for _ in range(n + 1)]
    for manager, reportee in zip(managers, reportees):
        reports[manager].append(reportee)
    order, boss = [1], [0] * (n + 1)
    for employee in order:  # order grows while we walk it
        for report in reports[employee]:
            boss[report] = employee
            order.append(report)
    return order, boss


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def orgHeight(self, n: int, managers: List[int], reportees: List[int]) -> int:
        order, boss = _walk(n, managers, reportees)
        level = [0] * (n + 1)
        level[1] = 1
        for employee in order[1:]:
            level[employee] = level[boss[employee]] + 1
        return max(level)

    # ---- level 2 ----------------------------------------------------------
    def minPromotions(self, n: int, managers: List[int], reportees: List[int], h: int) -> int:
        if h == 1:
            return 0 if n == 1 else -1  # nobody fits below the CEO
        order, boss = _walk(n, managers, reportees)
        span = [0] * (n + 1)  # levels the employee's kept subtree spans
        promotions = 0
        for employee in reversed(order[1:]):
            span[employee] += 1  # the employee itself, below its deepest kept report
            if span[employee] == h - 1 and boss[employee] != 1:
                promotions += 1  # promote it: its subtree leaves its manager's span
            else:
                span[boss[employee]] = max(span[boss[employee]], span[employee])
        return promotions
