class VirtualClock:
    """Time inside the sandbox, in seconds. It never reads the real clock.

    It moves in two ways: when the client sleeps on it, and when a request
    times out and the client spent the timeout waiting for an answer. Only
    the first counts as sleeping.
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

    def advance(self, seconds):
        """Time passing that is not a sleep, such as waiting out a timeout."""
        self._now += seconds
