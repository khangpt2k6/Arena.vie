from bisect import bisect_right


class TimeMap:
    """Each key maps to two parallel lists: its timestamps and its values.

    Timestamps for one key arrive strictly increasing, so appending keeps the
    timestamp list sorted and get can binary search it. set is amortized O(1),
    get is O(log n) for n values stored under the key, and latest is O(1).
    """

    def __init__(self):
        self._history = {}

    def set(self, key, value, timestamp):
        if key not in self._history:
            self._history[key] = ([], [])
        timestamps, values = self._history[key]
        timestamps.append(timestamp)
        values.append(value)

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
