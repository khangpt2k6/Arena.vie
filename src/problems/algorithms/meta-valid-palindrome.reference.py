# Three palindrome checks, each a step up from the last: skip what is not a
# letter or digit, then allow one deletion, then allow k. The first two are
# two pointers in O(n); the third is a table over substrings in O(n^2).


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def isPalindrome(self, s: str) -> bool:
        # Two pointers that step over anything that is not a letter or digit,
        # so no cleaned copy of the string is built.
        i, j = 0, len(s) - 1
        while i < j:
            if not s[i].isalnum():
                i += 1
            elif not s[j].isalnum():
                j -= 1
            elif s[i].lower() != s[j].lower():
                return False
            else:
                i += 1
                j -= 1
        return True

    # ---- level 2 ----------------------------------------------------------
    def validPalindrome(self, s: str) -> bool:
        def is_range_palindrome(i, j):
            while i < j:
                if s[i] != s[j]:
                    return False
                i += 1
                j -= 1
            return True

        # Walk in from both ends. At the first mismatch one of the two
        # characters has to go: try both, each with one more linear check.
        i, j = 0, len(s) - 1
        while i < j:
            if s[i] != s[j]:
                return is_range_palindrome(i + 1, j) or is_range_palindrome(i, j - 1)
            i += 1
            j -= 1
        return True

    # ---- level 3 ----------------------------------------------------------
    def isValidPalindrome(self, s: str, k: int) -> bool:
        # cost[j] is the fewest deletions that make s[i..j] a palindrome, for
        # the row i being filled. Rows run from the end of the string back to
        # the start, so one list holds the row below and the row being built.
        n = len(s)
        if n <= 1:
            return True
        cost = [0] * n
        for i in range(n - 2, -1, -1):
            inner = 0  # cost of s[i+1..j-1], read before it is overwritten
            for j in range(i + 1, n):
                below = cost[j]  # cost of s[i+1..j]
                if s[i] == s[j]:
                    cost[j] = inner
                else:
                    cost[j] = 1 + min(below, cost[j - 1])
                inner = below
        return cost[n - 1] <= k
