# Kahn's algorithm over at most 26 letters. Only adjacent words say anything:
# the first letter where they differ is ordered, and nothing after it is. A
# word followed by its own proper prefix can never be sorted, so that list has
# no valid order. For a unique answer the judge can compare, the ready letter
# that comes first in English is always placed next, which is what the heap is
# for. Any valid order would do in the real round.


def _letters_after(words: List[str]) -> Optional[Dict[str, Set[str]]]:
    """Letter -> letters that must come after it, or None if no order exists."""
    after = {letter: set() for letter in set("".join(words))}
    for first, second in zip(words, words[1:]):
        for a, b in zip(first, second):
            if a != b:
                # The first difference is the only thing this pair says.
                after[a].add(b)
                break
        else:
            # One word is a prefix of the other, so the shorter must come first.
            if len(first) > len(second):
                return None
    return after


class Solution:
    def alienOrder(self, words: List[str]) -> str:
        after = _letters_after(words)
        if after is None:
            return ""
        waiting = {letter: 0 for letter in after}
        for later in after.values():
            for letter in later:
                waiting[letter] += 1
        ready = [letter for letter, count in waiting.items() if count == 0]
        heapq.heapify(ready)
        order = []
        while ready:
            letter = heapq.heappop(ready)
            order.append(letter)
            for later in after[letter]:
                waiting[later] -= 1
                if waiting[later] == 0:
                    heapq.heappush(ready, later)
        # A letter on a cycle never runs out of letters it waits for, so it is
        # never placed and the order comes up short.
        return "".join(order) if len(order) == len(after) else ""
