# Words are nodes and one changed letter is an edge, so the fewest changes is
# a breadth first search. Neighbours come from trying every letter at every
# position against a set, not from comparing every pair of words.

LETTERS = 'abcdefghijklmnopqrstuvwxyz'


def neighbours(word, allowed):
    for i, current in enumerate(word):
        for letter in LETTERS:
            if letter != current:
                candidate = word[:i] + letter + word[i + 1:]
                if candidate in allowed:
                    yield candidate


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def minSteps(self, source: str, target: str, words: List[str]) -> int:
        if source == target:
            return 0
        allowed = set(words)
        if target not in allowed:
            return -1
        seen = {source}
        frontier = [source]
        steps = 0
        while frontier:
            steps += 1
            following = []
            for word in frontier:
                for nxt in neighbours(word, allowed):
                    if nxt == target:
                        return steps
                    if nxt not in seen:
                        seen.add(nxt)
                        following.append(nxt)
            frontier = following
        return -1

    # ---- level 2 ----------------------------------------------------------
    def shortestPath(self, source: str, target: str, words: List[str]) -> List[str]:
        if source == target:
            return [source]
        allowed = set(words)
        if target not in allowed:
            return []
        # Distance from every word to the target, by a search from the target.
        dist = {target: 0}
        frontier = [target]
        while frontier:
            following = []
            for word in frontier:
                for nxt in neighbours(word, allowed):
                    if nxt not in dist:
                        dist[nxt] = dist[word] + 1
                        following.append(nxt)
            frontier = following
        # Walk forward, always to the smallest word that is one step closer.
        options = [w for w in neighbours(source, allowed) if w in dist]
        if not options:
            return []
        left = min(dist[w] for w in options)
        path = [source, min(w for w in options if dist[w] == left)]
        while path[-1] != target:
            left -= 1
            path.append(min(w for w in neighbours(path[-1], allowed) if dist.get(w) == left))
        return path
