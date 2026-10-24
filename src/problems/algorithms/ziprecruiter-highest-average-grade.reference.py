# One pass to sum each student's grades and count them, then the largest
# average. Averages are compared as fractions (a * d against c * b), so no
# float rounding can make two different averages look equal.


class Solution:
    def bestStudent(self, records: List[str]) -> str:
        total = defaultdict(int)
        count = defaultdict(int)
        for record in records:
            name, grade = record.rsplit(": ", 1)
            total[name] += int(grade)
            count[name] += 1
        best = None
        for name in total:
            if best is None or total[name] * count[best] > total[best] * count[name]:
                best = name
        return best
