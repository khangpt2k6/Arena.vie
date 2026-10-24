# Group by key in one pass with a dictionary, then sort the keys once. For
# several aggregations, keep one small running state per key (count, sum, min,
# max) and derive every answer from it at the end: AVG is sum / count, never an
# average of averages. The same state is what lets rows arrive in batches,
# since each batch only folds its own rows into it.

FINISH = {
    "SUM": lambda count, total, low, high: total,
    "COUNT": lambda count, total, low, high: count,
    "MIN": lambda count, total, low, high: low,
    "MAX": lambda count, total, low, high: high,
    "AVG": lambda count, total, low, high: total / count,
}


def _fold(state, rows):
    for key, value in rows:
        entry = state.get(key)
        if entry is None:
            state[key] = [1, value, value, value]
        else:
            entry[0] += 1
            entry[1] += value
            if value < entry[2]:
                entry[2] = value
            if value > entry[3]:
                entry[3] = value


def _table(state, ops):
    finishers = [FINISH[op] for op in ops]
    table = []
    for key in sorted(state):
        count, total, low, high = state[key]
        table.append([key] + [finish(count, total, low, high) for finish in finishers])
    return table


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def aggregateTable(self, rows: List[list]) -> List[list]:
        totals = {}
        for key, value in rows:
            totals[key] = totals.get(key, 0) + value
        return [[key, totals[key]] for key in sorted(totals)]

    # ---- level 2 ----------------------------------------------------------
    def aggregateMany(self, rows: List[list], ops: List[str]) -> List[list]:
        state = {}
        _fold(state, rows)
        return _table(state, ops)

    # ---- level 3 ----------------------------------------------------------
    def aggregateBatches(self, batches: List[List[list]], ops: List[str]) -> List[List[list]]:
        state = {}
        tables = []
        for batch in batches:
            _fold(state, batch)
            tables.append(_table(state, ops))
        return tables
