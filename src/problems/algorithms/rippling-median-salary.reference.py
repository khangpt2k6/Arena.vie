# Median of Two Sorted Arrays wearing a payroll export. Two things change:
# every number is inside a string, and the lists run from the highest salary
# down. Read a salary only when the search asks for it, through an index that
# counts from the low end, and LeetCode 4's binary search works unchanged.
#
# Level 2 has a team per list, where one cut no longer fixes the others, so
# it binary searches the salary value and counts how many are at most it.

MAX_SALARY = 10**7


def salary_of(entry: str) -> int:
    """'  $185000 , Priya Shah , Account Executive' -> 185000."""
    field = entry.split(',', 1)[0].strip()
    if field.startswith('$'):
        field = field[1:]
    return int(field)


def ascending(team: List[str], i: int) -> int:
    """The i-th lowest salary on a team listed highest first."""
    return salary_of(team[len(team) - 1 - i])


def count_at_most(team: List[str], x: int) -> int:
    """How many salaries on a team are at most x, by binary search."""
    lo, hi = 0, len(team)  # ends at the first entry whose salary is at most x
    while lo < hi:
        mid = (lo + hi) // 2
        if salary_of(team[mid]) <= x:
            hi = mid
        else:
            lo = mid + 1
    return len(team) - lo


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def medianSalary(self, sales: List[str], marketing: List[str]) -> float:
        a, b = (sales, marketing) if len(sales) <= len(marketing) else (marketing, sales)
        m, n = len(a), len(b)
        half = (m + n + 1) // 2  # the low side gets the extra one when odd
        lo, hi = 0, m
        while lo <= hi:
            i = (lo + hi) // 2  # how many of the shorter team's lowest go low
            j = half - i
            # An empty side is an infinity, so it never decides a comparison.
            low_a = ascending(a, i - 1) if i > 0 else float('-inf')
            high_a = ascending(a, i) if i < m else float('inf')
            low_b = ascending(b, j - 1) if j > 0 else float('-inf')
            high_b = ascending(b, j) if j < n else float('inf')
            if low_a > high_b:
                hi = i - 1
            elif low_b > high_a:
                lo = i + 1
            else:
                if (m + n) % 2:
                    return float(max(low_a, low_b))
                return (max(low_a, low_b) + min(high_a, high_b)) / 2
        raise ValueError('a team is not sorted highest first')

    # ---- level 2 ----------------------------------------------------------
    def medianSalaryAcrossTeams(self, teams: List[List[str]]) -> float:
        total = sum(len(team) for team in teams)

        def kth_lowest(k):
            # The least salary with at least k salaries at or below it.
            lo, hi = 0, MAX_SALARY
            while lo < hi:
                mid = (lo + hi) // 2
                if sum(count_at_most(team, mid) for team in teams) >= k:
                    hi = mid
                else:
                    lo = mid + 1
            return lo

        if total % 2:
            return float(kth_lowest(total // 2 + 1))
        return (kth_lowest(total // 2) + kth_lowest(total // 2 + 1)) / 2
