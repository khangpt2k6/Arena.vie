# Using a robot to print the lexicographically smallest string, LeetCode 2434.
# The robot's string t is a stack. Write its top whenever no letter still
# unread in s is smaller, which needs the smallest letter of every suffix.


class Solution:
    def robotWithString(self, s: str) -> str:
        n = len(s)
        # smallest[i] is the smallest letter in s[i:]. Past the end it is "{",
        # which sorts after "z", so the stack empties once s runs out.
        smallest = ["{"] * (n + 1)
        for i in range(n - 1, -1, -1):
            smallest[i] = min(s[i], smallest[i + 1])
        stack, paper = [], []
        for i, ch in enumerate(s):
            stack.append(ch)
            # A tie writes too: waiting cannot bring a smaller letter.
            while stack and stack[-1] <= smallest[i + 1]:
                paper.append(stack.pop())
        return "".join(paper)
