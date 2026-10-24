# Resolve every path to its list of names with a stack (LeetCode 71), then
# walk all the lists from the end while their names agree. Names are compared
# whole, so "myleaf.txt" and "leaf.txt" share nothing.


def _resolve(path):
    names = []
    for part in path.split("/"):
        if part == "" or part == ".":
            continue
        if part == "..":
            names.pop()  # the input never climbs above the root
        else:
            names.append(part)
    return names


class Solution:
    def commonSuffixPath(self, paths: List[str]) -> str:
        resolved = [_resolve(path) for path in paths]
        shortest = min(len(names) for names in resolved)
        common = 0
        while common < shortest:
            name = resolved[0][-1 - common]
            if any(names[-1 - common] != name for names in resolved):
                break
            common += 1
        if common == 0:
            return ""
        return "/" + "/".join(resolved[0][len(resolved[0]) - common:])
