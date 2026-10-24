# Pay = basePay * workdays + bonus * (days that follow a workday). In a run of
# w workdays, w - 1 days follow a workday, so the second term is
# workdays - runs. Every flip adds a workday and pay never goes down, so use
# min(k, rest days) flips. The workday count is then fixed, and the only thing
# left to choose is how few runs of work remain. A flip next to a run never
# adds a run; filling a whole gap between two runs removes one. So close the
# shortest gaps first and spend whatever is left next to any run.


class Solution:
    def maxPay(self, basePay: int, bonus: int, schedule: str, k: int) -> int:
        n = len(schedule)
        work = schedule.count('1')
        flips = min(k, n - work)

        # Lengths of the maximal runs, as (char, length) pairs.
        runs = []
        i = 0
        while i < n:
            j = i
            while j < n and schedule[j] == schedule[i]:
                j += 1
            runs.append((schedule[i], j - i))
            i = j

        if work == 0:
            # No run to grow: the first flip starts one, the rest extend it.
            blocks = 1 if flips > 0 else 0
        else:
            blocks = sum(1 for ch, _ in runs if ch == '1')
            # Gaps of rest days with work on both sides.
            gaps = sorted(length for idx, (ch, length) in enumerate(runs)
                          if ch == '0' and 0 < idx < len(runs) - 1)
            left = flips
            for gap in gaps:
                if gap > left:
                    break
                left -= gap
                blocks -= 1

        workdays = work + flips
        return basePay * workdays + bonus * (workdays - blocks)
