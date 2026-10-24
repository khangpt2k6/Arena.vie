# Three sliding windows over one string. The right end walks forward one
# character at a time, and the left end only ever moves forward too, so each
# level is one pass: every character enters the window once and leaves once.
from collections import Counter


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def lengthOfLongestSubstring(self, s: str) -> int:
        # Where each character was last seen. A repeat inside the window pulls
        # the left end to just past the earlier copy; a repeat already left
        # behind (before `left`) changes nothing.
        last_seen = {}
        left = best = 0
        for right, ch in enumerate(s):
            if last_seen.get(ch, -1) >= left:
                left = last_seen[ch] + 1
            last_seen[ch] = right
            best = max(best, right - left + 1)
        return best

    # ---- level 2 ----------------------------------------------------------
    def lengthOfLongestSubstringKDistinct(self, s: str, k: int) -> int:
        # How many times each character sits in the window. When a new
        # character pushes the count of distinct ones past k, shrink from the
        # left until one of them drops out completely.
        counts = Counter()
        left = best = 0
        for right, ch in enumerate(s):
            counts[ch] += 1
            while len(counts) > k:
                out = s[left]
                counts[out] -= 1
                if counts[out] == 0:
                    del counts[out]
                left += 1
            best = max(best, right - left + 1)
        return best

    # ---- level 3 ----------------------------------------------------------
    def minWindow(self, s: str, t: str) -> str:
        # `need` is what the window still owes, per character. `missing` is
        # the total still owed, so "the window covers t" is one comparison.
        need = Counter(t)
        missing = len(t)
        left = 0
        best_start, best_len = 0, 0
        for right, ch in enumerate(s):
            if need[ch] > 0:
                missing -= 1
            need[ch] -= 1
            if missing:
                continue
            # The window covers t. Drop characters from the left while it
            # still does: those are the ones the window holds a spare of.
            while need[s[left]] < 0:
                need[s[left]] += 1
                left += 1
            length = right - left + 1
            if best_len == 0 or length < best_len:
                best_start, best_len = left, length
            # Give up the left character, which t needs, and look for the
            # next window that covers t again.
            need[s[left]] += 1
            missing += 1
            left += 1
        return s[best_start:best_start + best_len]
