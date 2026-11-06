# Interface names written compactly, the way switch configs list ports:
# Ethernet{1-2}/{1-4} stands for Ethernet1/1 through Ethernet2/4. Parse the
# pattern once into groups, where literal text is a group with one value,
# then expand that structure as the product of its groups and format it.


def parse_entry(entry):
    """The values one brace entry stands for: 7, or a range such as 1-3."""
    if "-" in entry:
        lo, hi = entry.split("-")
        return [str(v) for v in range(int(lo), int(hi) + 1)]
    return [entry]


def parse(pattern):
    """The pattern as a list of groups, each the list of its values."""
    groups = []
    i = 0
    while i < len(pattern):
        if pattern[i] == "{":
            close = pattern.index("}", i)
            values = []
            for entry in pattern[i + 1:close].split(","):
                values.extend(parse_entry(entry))
            groups.append(values)
            i = close + 1
        else:
            end = i
            while end < len(pattern) and pattern[end] != "{":
                end += 1
            groups.append([pattern[i:end]])
            i = end
    return groups


class Solution:
    def decompress(self, s: str) -> str:
        # Odometer order: the outer loop runs over the names built so far,
        # so the first group changes slowest. Format only at the very end.
        results = [""]
        for values in parse(s):
            results = [prefix + v for prefix in results for v in values]
        return ", ".join(results)
