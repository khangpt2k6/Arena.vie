# Interface names written compactly, the way switch configs list ports:
# Ethernet{1-3} stands for Ethernet1, Ethernet2 and Ethernet3. Parse the
# pattern once into groups, where literal text is a group with one value,
# then every level works on that structure: expand takes the product of the
# groups, and the k-th lookup reads k as a mixed radix number over them.


def parse_entry(entry):
    """One brace entry as (kind, start, size): 7, 1-3, a-c or a plain word."""
    if "-" in entry:
        lo, hi = entry.split("-")
        if lo.isdigit():
            return ("num", int(lo), int(hi) - int(lo) + 1)
        return ("chr", ord(lo), ord(hi) - ord(lo) + 1)
    return ("word", entry, 1)


def value_at(entry, offset):
    kind, start, _ = entry
    if kind == "num":
        return str(start + offset)
    if kind == "chr":
        return chr(start + offset)
    return start


def parse(pattern):
    """The pattern as a list of groups, each a list of entries, in order."""
    groups = []
    i = 0
    while i < len(pattern):
        if pattern[i] == "{":
            close = pattern.index("}", i)
            groups.append([parse_entry(e) for e in pattern[i + 1:close].split(",")])
            i = close + 1
        else:
            end = i
            while end < len(pattern) and pattern[end] != "{":
                end += 1
            groups.append([("word", pattern[i:end], 1)])
            i = end
    return groups


def split_outside_braces(s, sep):
    """Split s at every sep that is not inside a pair of braces."""
    pieces, depth, start = [], 0, 0
    for i, ch in enumerate(s):
        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
        elif ch == sep and depth == 0:
            pieces.append(s[start:i])
            start = i + 1
    pieces.append(s[start:])
    return pieces


class Solution:
    # ---- level 1 ----------------------------------------------------------
    # Level 2 extends this same method.
    def expand(self, s: str) -> List[str]:
        # Odometer order: the outer loop runs over the strings built so far,
        # so the first group changes slowest.
        results = [""]
        for group in parse(s):
            values = [value_at(e, o) for e in group for o in range(e[2])]
            results = [prefix + v for prefix in results for v in values]
        return results

    # ---- level 3 ----------------------------------------------------------
    def expandAll(self, s: str) -> List[List[str]]:
        answer = []
        for part in s.split(";"):
            patterns = [p.strip() for p in split_outside_braces(part, ",")]
            names = []
            for pattern in patterns:
                if pattern:
                    names.extend(self.expand(pattern))
            if names:
                answer.append(names)
        return answer

    # ---- level 4 ----------------------------------------------------------
    def kthExpansion(self, s: str, k: int) -> str:
        # The last group is the lowest digit. Peel it off with divmod, then
        # walk that group's entries until the offset lands inside one.
        pieces = []
        for group in reversed(parse(s)):
            size = sum(e[2] for e in group)
            k, offset = divmod(k, size)
            for entry in group:
                if offset < entry[2]:
                    pieces.append(value_at(entry, offset))
                    break
                offset -= entry[2]
        return "".join(reversed(pieces))
