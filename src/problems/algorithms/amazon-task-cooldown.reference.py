# Both levels are decided by the most frequent letter. Level 1 counts the
# frame it forces: (maxCount - 1) blocks of n + 1 slots, plus one slot for
# every letter tied for the max, unless the tasks overflow the frame. Level 2
# builds the string left to right, always placing the letter with the most
# copies left among those whose cooldown has passed.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def leastInterval(self, tasks: List[str], n: int) -> int:
        counts = Counter(tasks)
        most = max(counts.values())
        tied = sum(1 for c in counts.values() if c == most)
        return max(len(tasks), (most - 1) * (n + 1) + tied)

    # ---- level 2 ----------------------------------------------------------
    def rearrange(self, s: str, k: int) -> str:
        counts = [0] * 26
        for ch in s:
            counts[ord(ch) - 97] += 1
        last = [-(10**9)] * 26  # index where each letter was last placed
        out = []
        for i in range(len(s)):
            best = -1
            for c in range(26):
                # Strict > keeps the alphabetically first letter on a tie.
                if counts[c] and i - last[c] >= k and (best < 0 or counts[c] > counts[best]):
                    best = c
            if best < 0:
                return ""  # every letter left is still cooling down
            out.append(chr(97 + best))
            counts[best] -= 1
            last[best] = i
        return "".join(out)
