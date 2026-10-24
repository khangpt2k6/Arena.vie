# Dasher pay. Paying 30 cents a minute for every ongoing order is the same as
# paying each order 30 cents for every minute it was ongoing, so the total is
# a sum over orders. Peak minutes pay that order-minute twice. Level 3 is
# about the data, not the maths: clean it first, then reuse level 2.

RATE = 30  # cents per minute per ongoing order


def _minute(clock):
    return int(clock[:2]) * 60 + int(clock[3:])


def _peak_before(peaks):
    # before[t] = how many peak minutes fall before minute t, for 0..1440.
    peak = [0] * 1440
    for start, end in peaks:
        for m in range(_minute(start), _minute(end)):
            peak[m] = 1
    before = [0] * 1441
    for m in range(1440):
        before[m + 1] = before[m] + peak[m]
    return before


def _pay(spans, peaks):
    # spans: (accepted minute, fulfilled minute) for each paid order.
    before = _peak_before(peaks)
    total = 0
    for start, end in spans:
        total += RATE * ((end - start) + (before[end] - before[start]))
    return total


def _spans(events):
    accepted = {}
    spans = []
    for clock, order, status in events:
        if status == "ACCEPTED":
            accepted[order] = _minute(clock)
        else:
            spans.append((accepted[order], _minute(clock)))
    return spans


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def dasherPay(self, events: List[List[str]]) -> int:
        return _pay(_spans(events), [])

    # ---- level 2 ----------------------------------------------------------
    def dasherPayWithPeaks(self, events: List[List[str]], peaks: List[List[str]]) -> int:
        return _pay(_spans(events), peaks)

    # ---- level 3 ----------------------------------------------------------
    def dasherPayout(self, events: List[List[str]], peaks: List[List[str]]) -> int:
        # Keep the earliest time per (order, status): a resent event repeats
        # one already seen. Then pay only orders with both ends, in the right
        # order, and never cancelled. Other statuses carry no pay data.
        first = {}
        for clock, order, status in events:
            key = (order, status)
            minute = _minute(clock)
            if key not in first or minute < first[key]:
                first[key] = minute
        spans = []
        for (order, status), start in first.items():
            if status != "ACCEPTED":
                continue
            end = first.get((order, "FULFILLED"))
            if end is None or end < start or (order, "CANCELED") in first:
                continue
            spans.append((start, end))
        return _pay(spans, peaks)
