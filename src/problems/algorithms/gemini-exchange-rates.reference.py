# Currency conversion over known pairs, LeetCode 399 in an exchange's terms.
# A weighted union-find: every currency points toward a root, and stores how
# many units of its parent one unit of it buys. A query is then two walks to
# the root and one division, however many pairs sit between the currencies.


class _RateBook:
    def __init__(self):
        self.parent = {}
        self.weight = {}  # weight[c] = units of parent[c] that one c buys

    def add(self, currency):
        if currency not in self.parent:
            self.parent[currency] = currency
            self.weight[currency] = 1.0

    def find(self, c):
        # Walk up iteratively, then point every currency on the path straight
        # at the root, multiplying the weights on the way.
        path = []
        while self.parent[c] != c:
            path.append(c)
            c = self.parent[c]
        root = c
        for node in reversed(path):
            up = self.parent[node]
            if up != root:
                self.weight[node] *= self.weight[up]
            self.parent[node] = root
        return root

    def quote(self, base, quote, rate):
        """Record 1 base = rate quote."""
        self.add(base)
        self.add(quote)
        root_base, root_quote = self.find(base), self.find(quote)
        if root_base != root_quote:
            # Restate the quote between the two roots.
            self.parent[root_base] = root_quote
            self.weight[root_base] = rate * self.weight[quote] / self.weight[base]

    def rate(self, source, target):
        if source not in self.parent or target not in self.parent:
            return -1.0
        if self.find(source) != self.find(target):
            return -1.0
        return self.weight[source] / self.weight[target]


class Solution:
    def convert(self, pairs: List[List[str]], rates: List[float], queries: List[List[str]]) -> List[float]:
        book = _RateBook()
        for (base, quote), rate in zip(pairs, rates):
            book.quote(base, quote, rate)
        return [book.rate(source, target) for source, target in queries]
