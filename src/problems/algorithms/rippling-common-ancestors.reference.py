# Three questions over one list of (parent, child) pairs. Each one only ever
# walks upwards, so the useful index is child -> parents. The walks use an
# explicit stack or queue: a family line thousands of generations deep is far
# past Python's recursion limit.


def parents_of(pairs: List[List[int]]) -> Dict[int, List[int]]:
    parents = defaultdict(list)
    for parent, child in pairs:
        parents[child].append(parent)
    return parents


def ancestors(parents: Dict[int, List[int]], person: int) -> Set[int]:
    """Everyone above person, each visited once however many paths lead there."""
    seen = set()
    stack = list(parents.get(person, []))
    while stack:
        above = stack.pop()
        if above not in seen:
            seen.add(above)
            stack.extend(parents.get(above, []))
    return seen


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def findZeroAndOneParent(self, pairs: List[List[int]]) -> List[List[int]]:
        count = Counter()
        people = set()
        for parent, child in pairs:
            people.update((parent, child))
            count[child] += 1
        zero = sorted(p for p in people if count[p] == 0)
        one = sorted(p for p in people if count[p] == 1)
        return [zero, one]

    # ---- level 2 ----------------------------------------------------------
    def hasCommonAncestor(self, pairs: List[List[int]], a: int, b: int) -> bool:
        parents = parents_of(pairs)
        return not ancestors(parents, a).isdisjoint(ancestors(parents, b))

    # ---- level 3 ----------------------------------------------------------
    def earliestAncestor(self, pairs: List[List[int]], x: int) -> int:
        parents = parents_of(pairs)
        above = ancestors(parents, x)
        if not above:
            return -1
        # Generations along the longest chain up from x. Visit a person only
        # after every child of theirs on the way up from x (Kahn's algorithm),
        # so their count is final when they pass it on.
        waiting = Counter()
        for person in above | {x}:
            for parent in parents.get(person, []):
                waiting[parent] += 1
        generation = {x: 0}
        queue = [x]
        for person in queue:  # the list grows as we walk it
            for parent in parents.get(person, []):
                generation[parent] = max(generation.get(parent, 0), generation[person] + 1)
                waiting[parent] -= 1
                if waiting[parent] == 0:
                    queue.append(parent)
        return min(above, key=lambda person: (-generation[person], person))
