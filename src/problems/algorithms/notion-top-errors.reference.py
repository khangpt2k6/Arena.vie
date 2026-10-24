# Parse, filter, count, sort. A record counts when its timestamp is in
# [startTime, endTime), its status is 400 or more, and it carries an error
# string. Ranking is by count, highest first, then by error name. For many
# windows over the same logs, keep each error's timestamps sorted and count a
# window with two binary searches instead of rescanning the records.
import json
from bisect import bisect_left


def _is_int(value):
    # bool is a subclass of int in Python, but true is not a status code.
    return type(value) is int


def _error_of(record):
    if not _is_int(record.get("timestamp")) or not _is_int(record.get("status")):
        return None
    if record["status"] < 400:
        return None
    error = record.get("error")
    return error if isinstance(error, str) and error else None


def _rank(counts, k):
    ranked = sorted(counts.items(), key=lambda item: (-item[1], item[0]))
    return [[error, count] for error, count in ranked[:k]]


def _count(records, startTime, endTime):
    counts = {}
    for record in records:
        error = _error_of(record)
        if error is not None and startTime <= record["timestamp"] < endTime:
            counts[error] = counts.get(error, 0) + 1
    return counts


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def topErrors(self, logs: str, startTime: int, endTime: int, k: int) -> List[list]:
        return _rank(_count(json.loads(logs), startTime, endTime), k)

    # ---- level 2 ----------------------------------------------------------
    def topErrorsFromLines(self, lines: List[str], startTime: int, endTime: int, k: int) -> List[list]:
        records = []
        for line in lines:
            try:
                record = json.loads(line)
            except ValueError:
                continue
            if isinstance(record, dict):
                records.append(record)
        return _rank(_count(records, startTime, endTime), k)

    # ---- level 3 ----------------------------------------------------------
    def topErrorsMany(self, logs: str, queries: List[List[int]]) -> List[List[list]]:
        times = {}
        for record in json.loads(logs):
            error = _error_of(record)
            if error is not None:
                times.setdefault(error, []).append(record["timestamp"])
        for stamps in times.values():
            stamps.sort()
        answers = []
        for startTime, endTime, k in queries:
            counts = {}
            for error, stamps in times.items():
                count = bisect_left(stamps, endTime) - bisect_left(stamps, startTime)
                if count > 0:
                    counts[error] = count
            answers.append(_rank(counts, k))
        return answers
