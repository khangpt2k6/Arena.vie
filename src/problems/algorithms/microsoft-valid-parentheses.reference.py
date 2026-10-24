# Brackets three ways: is the string valid, where does it first go wrong once
# other characters are mixed in, and the fewest deletions that make it valid.
# Each is one pass with a stack of the openers still waiting for a closer.

CLOSER_TO_OPENER = {")": "(", "]": "[", "}": "{"}


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def isValid(self, s: str) -> bool:
        stack = []
        for ch in s:
            if ch in CLOSER_TO_OPENER:
                if not stack or stack.pop() != CLOSER_TO_OPENER[ch]:
                    return False
            else:
                stack.append(ch)
        return not stack

    # ---- level 2 ----------------------------------------------------------
    def firstErrorIndex(self, s: str) -> int:
        # Indexes, not characters: the answer is a position. A closer that
        # finds nothing open, or the wrong kind on top, is the error. If the
        # scan ends clean, the oldest opener still open is the one to report.
        stack = []
        for i, ch in enumerate(s):
            if ch in "([{":
                stack.append(i)
            elif ch in CLOSER_TO_OPENER:
                if not stack or s[stack[-1]] != CLOSER_TO_OPENER[ch]:
                    return i
                stack.pop()
        return stack[0] if stack else -1

    # ---- level 3 ----------------------------------------------------------
    def minRemoveToMakeValid(self, s: str) -> str:
        # Each ')' pairs with the closest unpaired '(' before it. Mark the
        # ')' that find none, then the '(' still unpaired at the end, and
        # build the answer once, skipping the marks.
        drop = set()
        open_indexes = []
        for i, ch in enumerate(s):
            if ch == "(":
                open_indexes.append(i)
            elif ch == ")":
                if open_indexes:
                    open_indexes.pop()
                else:
                    drop.add(i)
        drop.update(open_indexes)
        return "".join(ch for i, ch in enumerate(s) if i not in drop)
