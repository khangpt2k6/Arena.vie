class Solution:
    def _alerts(self, logs, volume, resolve):
        rows = []
        for line in logs:
            stamp, merchant, code, count = line.split(',')
            rows.append((int(stamp), merchant, int(code), int(count)))

        window = deque()           # the logs in [T - 29, T]
        failures = defaultdict(int)  # (merchant, code) -> failures in the window
        successes = defaultdict(int)  # merchant -> 200s in the window
        active = defaultdict(set)    # merchant -> codes with an open alert
        events = []

        def firing(merchant, code):
            fails = failures[(merchant, code)]
            return fails >= 5 and (not volume or fails * 100 > successes[merchant])

        i = 0
        while i < len(rows):
            stamp = rows[i][0]
            j = i
            while j < len(rows) and rows[j][0] == stamp:   # every log at this second joins first
                _, merchant, code, count = rows[j]
                window.append(rows[j])
                if code == 200:
                    successes[merchant] += count
                else:
                    failures[(merchant, code)] += count
                j += 1
            while window[0][0] < stamp - 29:
                _, merchant, code, count = window.popleft()
                if code == 200:
                    successes[merchant] -= count
                else:
                    failures[(merchant, code)] -= count

            for _, merchant, code, _ in rows[i:j]:
                if code != 200 and code not in active[merchant] and firing(merchant, code):
                    active[merchant].add(code)
                    events.append((stamp, merchant, code, 'TRIGGER'))
            if resolve:
                for merchant in {row[1] for row in rows[i:j]}:
                    for code in sorted(active[merchant]):
                        if not firing(merchant, code):
                            active[merchant].discard(code)
                            events.append((stamp, merchant, code, 'RESOLVE'))
            i = j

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
