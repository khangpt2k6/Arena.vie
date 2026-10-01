class VirtualClock:
    """Time inside the sandbox, in seconds. It only moves when someone sleeps.

    Nothing here touches the real clock, so a run that waits an hour of API
    time finishes instantly and always waits the same amount.
    """

    def __init__(self, start=0):
        self._now = start
        self.slept = 0
        self.naps = []

    def now(self):
        return self._now

    def sleep(self, seconds):
        if isinstance(seconds, bool) or not isinstance(seconds, (int, float)):
            raise TypeError("sleep() takes a number of seconds, got %r" % (seconds,))
        if seconds < 0:
            raise ValueError("cannot sleep for a negative time: %r" % (seconds,))
        self._now += seconds
        self.slept += seconds
        self.naps.append(seconds)
