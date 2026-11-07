from bisect import bisect_left, bisect_right


class TimeMap:
    """Each key maps to two parallel lists, its timestamps and its values, sorted by time.

    Sorted timestamps let get binary search for the last version at or before
    a time, and keep the newest version at the end for latest. A write in time
    order lands at the end, so it is an append. A late write is inserted at its
    own time instead, which costs O(n) for the shift, while get stays O(log n)
    and latest stays O(1).
    """

    def __init__(self):
        self._history = {}

    def set(self, key, value, timestamp):
        if key not in self._history:
            self._history[key] = ([], [])
        timestamps, values = self._history[key]
        # bisect_left lands on an equal timestamp when there is one.
        position = bisect_left(timestamps, timestamp)
        if position < len(timestamps) and timestamps[position] == timestamp:
            values[position] = value
            return
        timestamps.insert(position, timestamp)
        values.insert(position, value)

    def get(self, key, timestamp):
        if key not in self._history:
            return ""
        timestamps, values = self._history[key]
        # Everything left of position is at or before timestamp.
        position = bisect_right(timestamps, timestamp)
        if position == 0:
            return ""
        return values[position - 1]

    def latest(self, key):
        if key not in self._history:
            return ""
        return self._history[key][1][-1]
