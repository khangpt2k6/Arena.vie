# A processor's four cores run its four tasks at the same time, so only its
# longest task matters. Pair the processor that is free first with the four
# longest tasks, the next one with the next four, and so on. Swapping any two
# tasks between processors out of that order can only push the latest finish
# time later, never earlier.


class Solution:
    def minProcessingTime(self, processorTime: List[int], tasks: List[int]) -> int:
        processors = sorted(processorTime)
        longest_first = sorted(tasks, reverse=True)
        answer = 0
        for i, start in enumerate(processors):
            # Tasks 4i .. 4i+3 go to this processor; 4i is the longest of them.
            answer = max(answer, start + longest_first[4 * i])
        return answer
