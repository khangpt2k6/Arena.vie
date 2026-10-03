# Run-length strings in both directions, then the nested bracket format.
# Three methods on Solution, the way LeetCode asks for them: none of them
# keeps anything between calls.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def expand(self, s: str) -> str:
        out = []
        i, n = 0, len(s)
        while i < n:
            letter = s[i]
            j = i + 1
            while j < n and s[j].isdigit():
                j += 1
            # Every digit after the letter belongs to the count: a12 is twelve,
            # and int("03") is 3, so leading zeros cost nothing.
            out.append(letter * int(s[i + 1:j]))
            i = j
        return "".join(out)

    # ---- level 2 ----------------------------------------------------------
    def compress(self, s: str) -> str:
        out = []
        i, n = 0, len(s)
        while i < n:
            j = i
            while j < n and s[j] == s[i]:
                j += 1
            out.append(s[i] + str(j - i))
            i = j
        return "".join(out)

    # ---- level 3 ----------------------------------------------------------
    def decode(self, s: str) -> str:
        # One frame per open bracket: the text built before it, and how many
        # times the bracketed part repeats.
        stack = []
        current, count = [], 0
        for ch in s:
            if ch.isdigit():
                count = count * 10 + int(ch)
            elif ch == "[":
                stack.append((current, count))
                current, count = [], 0
            elif ch == "]":
                before, times = stack.pop()
                before.append("".join(current) * times)
                current = before
            else:
                current.append(ch)
        return "".join(current)
