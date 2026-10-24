# Weighted sums over a nested list. Level 1 weighs each integer by its depth,
# level 2 by its height above the deepest integer. Both walk the list one
# level at a time, so neither needs recursion.
from typing import List, Union

Nested = List[Union[int, list]]


def _level_sums(nested_list):
    """The sum of the integers at each depth, and the deepest depth holding one.

    A level made only of lists adds a 0 to sums but does not move the deepest
    depth, which is what makes [[[]], 1] weigh 1 rather than 3 at level 2.
    """
    sums = []
    deepest = 0
    level = nested_list
    depth = 1
    while level:
        total = 0
        nxt = []
        for item in level:
            if isinstance(item, list):
                nxt.extend(item)
            else:
                total += item
                deepest = depth
        sums.append(total)
        level = nxt
        depth += 1
    return sums, deepest


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def depthSum(self, nestedList: Nested) -> int:
        sums, _ = _level_sums(nestedList)
        return sum(total * depth for depth, total in enumerate(sums, start=1))

    # ---- level 2 ----------------------------------------------------------
    def depthSumInverse(self, nestedList: Nested) -> int:
        # weight = maxDepth - depth + 1, where maxDepth only counts integers.
        sums, deepest = _level_sums(nestedList)
        return sum(sums[depth - 1] * (deepest - depth + 1) for depth in range(1, deepest + 1))
