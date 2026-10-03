from datetime import date, timedelta

DAY_MS = 86_400_000
EPOCH = date(1970, 1, 1)
DATASET_PATH = '/candidateTest/v3/problem/dataset'
RESULT_PATH = '/candidateTest/v3/problem/result'


class CallRecord:
    """One call from the dataset. Start is inclusive, end is exclusive."""

    def __init__(self, customer_id, call_id, start, end):
        self.customer_id = customer_id
        self.call_id = call_id
        self.start = start
        self.end = end


class DayPeak:
    """Every call one customer had running during one UTC day, clipped to it.

    Clipping is what keeps the answer inside the day. A call that started
    yesterday is live from this day's midnight, so the peak of the middle day
    of a long call can be exactly 00:00:00.000.
    """

    def __init__(self, customer_id, day):
        self._customer_id = customer_id
        self._day = day
        self._pieces = []

    def add(self, call):
        midnight = self._day * DAY_MS
        start = max(call.start, midnight)
        end = min(call.end, midnight + DAY_MS)
        self._pieces.append((start, end, call.call_id))

    def to_json(self):
        # An end sorts before a start at the same instant (0 before 1), so two
        # calls that only touch are never counted as overlapping.
        events = sorted(
            [(start, 1) for start, _, _ in self._pieces]
            + [(end, 0) for _, end, _ in self._pieces]
        )
        live = best = 0
        peak = None
        for at, is_start in events:
            live += 1 if is_start else -1
            if live > best:
                best, peak = live, at
        return {
            'customerId': self._customer_id,
            'date': (EPOCH + timedelta(days=self._day)).isoformat(),
            'maxConcurrentCalls': best,
            'timestamp': peak,
            # The peak is a piece start inside the day, so every piece live at
            # it starts at or before it and ends after it.
            'callIds': [cid for start, end, cid in self._pieces if start <= peak < end],
        }


class ConcurrencyReport:
    """Fetches the call records once, computes the daily peaks and posts them."""

    def __init__(self, client):
        self._client = client

    def submit(self) -> int:
        body = {'results': [peak.to_json() for peak in self._peaks()]}
        status, _message = self._client.post(RESULT_PATH, body)
        return status

    def _calls(self):
        dataset = self._client.get(DATASET_PATH)
        return [
            CallRecord(raw['customerId'], raw['callId'], raw['startTimestamp'], raw['endTimestamp'])
            for raw in dataset['callRecords']
        ]

    def _peaks(self):
        """One DayPeak per (customer, UTC day) that any call is live during."""
        days = {}
        for call in self._calls():
            # end is exclusive, so a call ending exactly at midnight does not
            # reach the next day: the last millisecond it is live is end - 1.
            for day in range(call.start // DAY_MS, (call.end - 1) // DAY_MS + 1):
                key = (call.customer_id, day)
                if key not in days:
                    days[key] = DayPeak(call.customer_id, day)
                days[key].add(call)
        return [days[key] for key in sorted(days)]
