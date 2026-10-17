# Money never touches a float here. A delivery costs
# hourlyRateCents * seconds / 3600 cents, so every amount is kept as the
# exact integer numerator rate * seconds (call it rate-seconds), and divided
# by 3600 only when it is shown, rounded half up once.
#
# Level 2 pays by end time, so unpaid deliveries sit in a min-heap keyed on
# their end and each one is popped exactly once. Level 3 is a sweep line over
# the deliveries that touch the 24 hour window. Level 4 gives each driver a
# rate history, and a delivery is priced once, when it is recorded, at the
# rate in effect when it started.
import bisect
import heapq

RATE_SECONDS_PER_CENT = 3600  # cents per hour times seconds, per cent
WINDOW_SECONDS = 24 * 60 * 60


def _dollars(rate_seconds: int) -> str:
    """An exact amount in rate-seconds as dollars, rounded half up to the cent."""
    cents = (rate_seconds + RATE_SECONDS_PER_CENT // 2) // RATE_SECONDS_PER_CENT
    return '%d.%02d' % (cents // 100, cents % 100)


class Driver:
    """A driver's rates over time. Each rate applies from its effective time on."""

    def __init__(self, rate_cents: int):
        self._times = [0]  # effective times, ascending
        self._rates = [rate_cents]

    def set_rate(self, rate_cents: int, effective: int) -> None:
        at = bisect.bisect_left(self._times, effective)
        if at < len(self._times) and self._times[at] == effective:
            self._rates[at] = rate_cents  # the later update for a time wins
        else:
            self._times.insert(at, effective)
            self._rates.insert(at, rate_cents)

    def cost(self, start: int, end: int) -> int:
        """The exact cost of one delivery at the rate when it started, in rate-seconds."""
        rate = self._rates[bisect.bisect_right(self._times, start) - 1]
        return rate * (end - start)


class PayQueue:
    """Unpaid deliveries, earliest end first.

    Paying up to a time pops exactly the deliveries it settles and never
    looks at the rest, so a delivery costs O(log n) once over its whole life.
    """

    def __init__(self):
        self._heap = []  # (end, cost)
        self._unpaid = 0

    def add(self, end: int, cost: int) -> None:
        heapq.heappush(self._heap, (end, cost))
        self._unpaid += cost

    def settle(self, up_to: int) -> int:
        """Pay every delivery that ended by up_to and return what they cost."""
        paid = 0
        while self._heap and self._heap[0][0] <= up_to:
            paid += heapq.heappop(self._heap)[1]
        self._unpaid -= paid
        return paid

    def unpaid(self) -> int:
        return self._unpaid


class ActivityLog:
    """Every delivery's time span, to ask how many overlapped."""

    def __init__(self):
        self._spans = []

    def add(self, start: int, end: int) -> None:
        self._spans.append((start, end))

    def peak(self, low: int, high: int) -> int:
        """The most spans in progress at one instant t, low <= t <= high.

        A span is in progress at t when start <= t < end. Spans that touch
        the window start at max(start, low). An end sorts before a start at
        the same instant, so back to back deliveries never overlap.
        """
        events = []
        for start, end in self._spans:
            if start <= high and end > low:
                events.append((max(start, low), 1))
                events.append((end, -1))
        events.sort()
        best = active = 0
        for _, change in events:
            active += change
            best = max(best, active)
        return best


class DeliveryCostTracker:

    def __init__(self):
        self._drivers = {}  # id -> Driver
        self._total = 0  # rate-seconds, paid or not
        self._queue = PayQueue()
        self._log = ActivityLog()

    # ---- level 1 ----------------------------------------------------------
    def addDriver(self, driverId: int, hourlyRateCents: int) -> bool:
        if driverId in self._drivers:
            return False
        self._drivers[driverId] = Driver(hourlyRateCents)
        return True

    def recordDelivery(self, driverId: int, startTime: int, endTime: int) -> bool:
        driver = self._drivers.get(driverId)
        if driver is None or endTime <= startTime:
            return False
        cost = driver.cost(startTime, endTime)
        self._total += cost
        self._queue.add(endTime, cost)
        self._log.add(startTime, endTime)
        return True

    def getTotalCost(self) -> str:
        return _dollars(self._total)

    # ---- level 2 ----------------------------------------------------------
    def payUpTo(self, upToTime: int) -> str:
        return _dollars(self._queue.settle(upToTime))

    def getTotalCostUnpaid(self) -> str:
        return _dollars(self._queue.unpaid())

    # ---- level 3 ----------------------------------------------------------
    def maxActiveDrivers(self, currentTime: int) -> int:
        return self._log.peak(currentTime - WINDOW_SECONDS, currentTime)

    # ---- level 4 ----------------------------------------------------------
    def updateDriverRate(self, driverId: int, hourlyRateCents: int, effectiveTime: int) -> bool:
        driver = self._drivers.get(driverId)
        if driver is None:
            return False
        driver.set_rate(hourlyRateCents, effectiveTime)
        return True
