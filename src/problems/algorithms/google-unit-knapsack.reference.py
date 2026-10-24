# Every copy weighs 1, so a bag of size W holds exactly the W most valuable
# copies. No table over the capacity is needed: sort the item types by value
# and take copies from the top until the bag is full.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def maxPackedValue(self, values: List[int], counts: List[int], capacity: int) -> int:
        total = 0
        room = capacity
        for value, count in sorted(zip(values, counts), reverse=True):
            if room == 0:
                break
            take = min(count, room)
            total += take * value
            room -= take
        return total

    # ---- level 2 ----------------------------------------------------------
    def maxValues(self, values: List[int], counts: List[int], capacities: List[int]) -> List[int]:
        # Sort once. used[k] copies of the k best types are worth worth[k]; a
        # bag of size c takes whole types while they fit, then part of the next.
        items = sorted(zip(values, counts), reverse=True)
        used = [0]
        worth = [0]
        for value, count in items:
            used.append(used[-1] + count)
            worth.append(worth[-1] + value * count)
        answers = []
        for capacity in capacities:
            k = bisect_right(used, capacity) - 1  # whole types that fit
            best = worth[k]
            if k < len(items):
                best += (capacity - used[k]) * items[k][0]
            answers.append(best)
        return answers
