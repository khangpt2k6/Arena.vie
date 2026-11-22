# Level 1 builds the strings one character at a time and never writes a
# prefix that cannot be finished. Level 2 never swaps anything: the lowest
# point of the running balance says how many swaps it takes.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def generateParenthesis(self, n: int) -> List[str]:
        found = []
        self._extend([], n, n, found)
        return found

    def _extend(self, prefix: List[str], opens: int, closes: int, found: List[str]) -> None:
        # opens and closes count what is still to be placed. A ')' fits only
        # while more '(' than ')' are already down, which is closes > opens.
        if closes == 0:
            found.append(''.join(prefix))
            return
        if opens > 0:
            prefix.append('(')
            self._extend(prefix, opens - 1, closes, found)
            prefix.pop()
        if closes > opens:
            prefix.append(')')
            self._extend(prefix, opens, closes - 1, found)
            prefix.pop()

    # ---- level 2 ----------------------------------------------------------
    def minSwaps(self, s: str) -> int:
        # balance = '[' minus ']' so far. Its lowest point, as a positive
        # number, is how many ']' have no '[' before them to match. Swapping
        # the first unmatched ']' with the last '[' fixes two of them.
        balance = 0
        lowest = 0
        for ch in s:
            balance += 1 if ch == '[' else -1
            lowest = min(lowest, balance)
        return (-lowest + 1) // 2
