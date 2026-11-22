# One monotonic stack, four questions. The stack holds the indices still
# waiting for a higher reading, and their readings never increase from the
# bottom to the top, so each new reading settles a run of them at once.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def nextGreater(self, readings: List[int]) -> List[int]:
        answer = [-1] * len(readings)
        waiting = []
        for i, value in enumerate(readings):
            while waiting and readings[waiting[-1]] < value:
                answer[waiting.pop()] = value
            waiting.append(i)
        return answer

    # ---- level 2 ----------------------------------------------------------
    def waitTime(self, readings: List[int]) -> List[int]:
        # Same stack. Store the distance instead of the value.
        answer = [0] * len(readings)
        waiting = []
        for i, value in enumerate(readings):
            while waiting and readings[waiting[-1]] < value:
                j = waiting.pop()
                answer[j] = i - j
            waiting.append(i)
        return answer

    # ---- level 3 ----------------------------------------------------------
    def nextGreaterCircular(self, readings: List[int]) -> List[int]:
        # Walk the day twice. The second lap only settles indices left over
        # from the first, so nothing is pushed twice and it stays O(n).
        n = len(readings)
        answer = [-1] * n
        waiting = []
        for i in range(2 * n):
            value = readings[i % n]
            while waiting and readings[waiting[-1]] < value:
                answer[waiting.pop()] = value
            if i < n:
                waiting.append(i)
        return answer

    # ---- level 4 ----------------------------------------------------------
    def canSeePersonsCount(self, heights: List[int]) -> List[int]:
        # The same waiting stack, now of people. Everyone shorter than the
        # newcomer sees them, and is then hidden behind them for good, so they
        # are popped. The first taller person left sees the newcomer too.
        answer = [0] * len(heights)
        waiting = []
        for i, height in enumerate(heights):
            while waiting and heights[waiting[-1]] < height:
                answer[waiting.pop()] += 1
            if waiting:
                answer[waiting[-1]] += 1
            waiting.append(i)
        return answer
