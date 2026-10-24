# Walk the days in order. A rain on a lake that is already full needs a dry
# day between its last rain and today; take the earliest one still free. The
# "earliest free dry day at or after x" lookup is a union-find over the days,
# where every day that is not a free dry day points past itself.


class Solution:
    def avoidFlood(self, rains: List[int]) -> List[int]:
        n = len(rains)
        # nxt[d] leads to the first free dry day >= d, or n if there is none.
        nxt = [d if rains[d] == 0 else d + 1 for d in range(n)] + [n]

        def free_from(day: int) -> int:
            root = day
            while nxt[root] != root:
                root = nxt[root]
            while nxt[day] != root:  # path compression
                nxt[day], day = root, nxt[day]
            return root

        answer = [1] * n  # a dry day nobody needs dries lake 1
        last_rain = {}  # lake -> the day it last filled
        for day, lake in enumerate(rains):
            if lake == 0:
                continue
            answer[day] = -1
            if lake in last_rain:
                dry = free_from(last_rain[lake] + 1)
                if dry > day:  # no free dry day since it filled
                    return []
                answer[dry] = lake
                nxt[dry] = dry + 1  # used up
            last_rain[lake] = day
        return answer
