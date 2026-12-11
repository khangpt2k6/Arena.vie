# Count the messages that mention each user with one scan per message, then
# count overlapping 2 by 2 squares by bucketing equal centers and looking only
# at the 24 nearby centers that can overlap.
from typing import Dict, List, Set, Tuple

ID_CHARS = set('abcdefghijklmnopqrstuvwxyz0123456789_')

# Half of the offsets within 2 in both directions, so each pair of different
# centers is counted from one side only.
HALF_OFFSETS = [(dx, dy) for dx in range(0, 3) for dy in range(-2, 3) if (dx, dy) > (0, 0)]


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def countMentions(self, messages: List[str]) -> List[str]:
        counts: Dict[str, int] = {}
        for message in messages:
            # A set, so a user named twice in one message counts once.
            for user in self.mentioned(message):
                counts[user] = counts.get(user, 0) + 1
        ranked = sorted(counts, key=lambda user: (-counts[user], user))
        return ['%s %d' % (user, counts[user]) for user in ranked]

    def mentioned(self, message: str) -> Set[str]:
        found: Set[str] = set()
        i = 0
        while i < len(message):
            if message[i] != '@':
                i += 1
                continue
            i = self.read_group(message, i + 1, found)
        return found

    def read_group(self, message: str, i: int, found: Set[str]) -> int:
        # Reads id,id,id starting at i and returns where the group stopped.
        while True:
            end = i
            while end < len(message) and message[end] in ID_CHARS:
                end += 1
            if end == i:
                return i  # no id here: the group is over
            found.add(message[i:end])
            if end == len(message) or message[end] != ',':
                return end
            i = end + 1  # past the comma; the next round checks for an id

    # ---- level 2 ----------------------------------------------------------
    def countOverlappingPairs(self, centers: List[List[int]]) -> int:
        at: Dict[Tuple[int, int], int] = {}
        for x, y in centers:
            at[(x, y)] = at.get((x, y), 0) + 1
        pairs = 0
        for (x, y), here in at.items():
            pairs += here * (here - 1) // 2  # squares on the same center
            for dx, dy in HALF_OFFSETS:
                pairs += here * at.get((x + dx, y + dy), 0)
        return pairs
