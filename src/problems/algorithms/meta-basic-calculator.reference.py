# One left to right scan with a stack of signed terms. A + or - starts a new
# term; * and / fold into the term on top, which is how they bind tighter.
# An open parenthesis saves the current stack and starts a fresh one; the
# matching close collapses it into a single number. A minus with nothing in
# front of it (at the start, or right after an open parenthesis) reads as
# 0 - x, which needs no special case at all. No recursion, so nesting depth
# never meets Python's frame limit.


def truncate_divide(a, b):
    # Division truncates toward zero, as in C and Java. Python's // floors,
    # which differs as soon as one side is negative: -7 // 2 is -4, not -3.
    q = abs(a) // abs(b)
    return q if (a >= 0) == (b > 0) else -q


class Solution:
    # ---- level 1 ----------------------------------------------------------
    # Levels 2 and 3 extend this same method.
    def calculate(self, s: str) -> int:
        def fold(terms, op, num):
            if op == "+":
                terms.append(num)
            elif op == "-":
                terms.append(-num)
            elif op == "*":
                terms.append(terms.pop() * num)
            else:
                terms.append(truncate_divide(terms.pop(), num))

        saved = []  # (terms, op) waiting outside each open parenthesis
        terms, op, num = [], "+", 0
        for ch in s:
            if ch.isdigit():
                num = num * 10 + ord(ch) - 48
                continue
            if ch == "(":
                saved.append((terms, op))
                terms, op, num = [], "+", 0
            elif ch in "+-*/)":
                fold(terms, op, num)
                if ch == ")":
                    num = sum(terms)
                    terms, op = saved.pop()
                else:
                    op, num = ch, 0
        fold(terms, op, num)
        return sum(terms)
