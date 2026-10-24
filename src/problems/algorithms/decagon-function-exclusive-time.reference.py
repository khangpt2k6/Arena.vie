# Calls nest like a stack, so the function on top of the stack is the one
# running. Keep `prev`, the first time unit nobody has been charged for yet. A
# start charges the caller up to just before it; an end charges the callee
# through its own (inclusive) timestamp. For the inclusive time, charge a
# call's whole span only when no other call of the same function is still on
# the stack, so recursion is not counted twice.
from typing import List


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def exclusiveTime(self, n: int, logs: List[str]) -> List[int]:
        result = [0] * n
        stack: List[int] = []
        prev = 0
        for log in logs:
            fid, kind, time = log.split(":")
            fid, time = int(fid), int(time)
            if kind == "start":
                if stack:
                    result[stack[-1]] += time - prev
                stack.append(fid)
                prev = time
            else:
                result[stack.pop()] += time - prev + 1
                prev = time + 1
        return result

    # ---- level 2 ----------------------------------------------------------
    def inclusiveTime(self, n: int, logs: List[str]) -> List[int]:
        result = [0] * n
        stack = []  # (function id, start time)
        open_calls = [0] * n  # calls of each function still on the stack
        for log in logs:
            fid, kind, time = log.split(":")
            fid, time = int(fid), int(time)
            if kind == "start":
                stack.append((fid, time))
                open_calls[fid] += 1
            else:
                fid, start = stack.pop()
                open_calls[fid] -= 1
                if open_calls[fid] == 0:  # the outermost call of fid
                    result[fid] += time - start + 1
        return result
