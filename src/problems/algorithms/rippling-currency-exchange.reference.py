# Three questions over one list of one-way quotes. Every walk follows the
# quotes forwards, so the useful index is from -> [(to, value)]. Nothing adds
# the reverse edge: a quote says nothing about converting back. The walks use
# an explicit stack or queue, since a chain of 5,000 quotes is far past
# Python's recursion limit.


def quotes_from(pairs: List[List[str]], values: List[float]) -> Dict[str, List[Tuple[str, float]]]:
    out = defaultdict(list)
    for (base, quote), value in zip(pairs, values):
        out[base].append((quote, value))
    return out


def best_rates(out: Dict[str, List[Tuple[str, float]]], source: str):
    """Best rate from source into every currency it reaches, and where it came from."""
    reached = {source}
    stack = [source]
    while stack:
        here = stack.pop()
        for there, _ in out.get(here, []):
            if there not in reached:
                reached.add(there)
                stack.append(there)
    # Settle a currency only after every quote into it from the reached part
    # (Kahn's algorithm started at source), so its best rate is final before
    # it passes it on. Quotes from currencies source cannot reach never count.
    waiting = Counter()
    for here in reached:
        for there, _ in out.get(here, []):
            waiting[there] += 1
    best = {source: 1.0}
    came_from = {}
    queue = [source]
    for here in queue:  # the list grows as we walk it
        for there, value in out.get(here, []):
            rate = best[here] * value
            if rate > best.get(there, 0.0):
                best[there] = rate
                came_from[there] = here
            waiting[there] -= 1
            if waiting[there] == 0:
                queue.append(there)
    return best, came_from


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def convert(self, pairs: List[List[str]], values: List[float], source: str, target: str) -> float:
        if source == target:
            return 1.0
        out = quotes_from(pairs, values)
        # At most one route leads anywhere, so the first rate found is the rate.
        rate = {source: 1.0}
        stack = [source]
        while stack:
            here = stack.pop()
            for there, value in out.get(here, []):
                if there not in rate:
                    rate[there] = rate[here] * value
                    stack.append(there)
        return rate.get(target, -1.0)

    # ---- level 2 ----------------------------------------------------------
    def bestRate(self, pairs: List[List[str]], values: List[float], source: str, target: str) -> float:
        if source == target:
            return 1.0
        best, _ = best_rates(quotes_from(pairs, values), source)
        return best.get(target, -1.0)

    # ---- level 3 ----------------------------------------------------------
    def bestRoute(self, pairs: List[List[str]], values: List[float], source: str, target: str) -> List[str]:
        if source == target:
            return [source]
        best, came_from = best_rates(quotes_from(pairs, values), source)
        if target not in best:
            return []
        route = [target]
        while route[-1] != source:
            route.append(came_from[route[-1]])
        return route[::-1]
