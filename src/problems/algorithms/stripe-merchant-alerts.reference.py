class Window:
    """The logs in [T - 29, T] as running totals."""

    def __init__(self, volume):
        self._volume = volume                # whether successes count against an alert
        self._logs = deque()
        self._failures = defaultdict(int)    # (merchant, code) -> failures in the window
        self._successes = defaultdict(int)   # merchant -> 200s in the window

    def _count(self, log, sign):
        _, merchant, code, count = log
        if code == 200:
            self._successes[merchant] += sign * count
        else:
            self._failures[(merchant, code)] += sign * count

    def move_to(self, stamp, logs):
        for log in logs:                     # every log at this second joins first
            self._logs.append(log)
            self._count(log, 1)
        while self._logs[0][0] < stamp - 29:
            self._count(self._logs.popleft(), -1)

    def firing(self, merchant, code):
        fails = self._failures[(merchant, code)]
        return fails >= 5 and (not self._volume or fails * 100 > self._successes[merchant])


def parse(line):
    stamp, merchant, code, count = line.split(',')
    return int(stamp), merchant, int(code), int(count)


class Solution:
    def _alerts(self, logs, volume, resolve):
        window = Window(volume)
        active = defaultdict(set)            # merchant -> codes with an open alert
        events = []
        for stamp, group in groupby(map(parse, logs), key=lambda log: log[0]):
            now = list(group)
            window.move_to(stamp, now)
            for _, merchant, code, _ in now:
                if code != 200 and code not in active[merchant] and window.firing(merchant, code):
                    active[merchant].add(code)
                    events.append((stamp, merchant, code, 'TRIGGER'))
            if resolve:
                logged = {merchant for _, merchant, _, _ in now}
                over = [(m, code) for m in logged for code in active[m] if not window.firing(m, code)]
                for merchant, code in over:
                    active[merchant].discard(code)
                    events.append((stamp, merchant, code, 'RESOLVE'))

        events.sort()
        return ['%d,%s,%s,%d' % (stamp, kind, merchant, code) for stamp, merchant, code, kind in events]

    # ---- level 1 ----------------------------------------------------------
    def triggerAlerts(self, logs: List[str]) -> List[str]:
        return self._alerts(logs, volume=False, resolve=False)

    # ---- level 2 ----------------------------------------------------------
    def triggerAlertsWithVolume(self, logs: List[str]) -> List[str]:
        return self._alerts(logs, volume=True, resolve=False)

    # ---- level 3 ----------------------------------------------------------
    def alertsWithResolve(self, logs: List[str]) -> List[str]:
        return self._alerts(logs, volume=True, resolve=True)
