# Brackets three ways: the depth of a string known to be valid, the depth of
# one that may not be, then the longest valid run of parentheses. Each is one
# pass from left to right.

CLOSER_TO_OPENER = {")": "(", "]": "[", "}": "{"}


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def maxDepth(self, s: str) -> int:
        # The string is valid, so a counter is enough: no need to check it.
        depth = best = 0
        for ch in s:
            if ch == "(":
                depth += 1
                best = max(best, depth)
            elif ch == ")":
                depth -= 1
        return best

    # ---- level 2 ----------------------------------------------------------
    def maxDepthChecked(self, s: str) -> int:
        # A stack of the openers still waiting for their closer. Its height is
        # the depth, and its top is the only opener a closer may match.
        stack = []
        best = 0
        for ch in s:
            if ch in "([{":
                stack.append(ch)
                best = max(best, len(stack))
            elif ch in CLOSER_TO_OPENER:
                if not stack or stack.pop() != CLOSER_TO_OPENER[ch]:
                    return -1
        return -1 if stack else best

    # ---- level 3 ----------------------------------------------------------
    def longestValidParentheses(self, s: str) -> int:
        # The bottom of the stack is the index just before the current valid
        # run; above it sit the indexes of '(' not matched yet. After a match,
        # the run ending here starts right after the new top.
        stack = [-1]
        best = 0
        for i, ch in enumerate(s):
            if ch == "(":
                stack.append(i)
                continue
            stack.pop()
            if stack:
                best = max(best, i - stack[-1])
            else:
                stack.append(i)  # an unmatched ')' cuts every run through it
        return best
