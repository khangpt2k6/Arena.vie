class Intersection:
    """A junction where at most one direction ever holds green.

    The phase is derived from the tick count rather than stored next to it.
    A single counter cannot disagree with itself, so the rule that two
    crossing directions are never green together holds by construction, not
    because every method remembers to keep a second field in step.
    """

    RED = 'red'
    YELLOW = 'yellow'
    GREEN = 'green'
    NOBODY = '-'

    def __init__(self, green_ticks, yellow_ticks, directions):
        self._require_count(green_ticks, 'green ticks', 1)
        self._require_count(yellow_ticks, 'yellow ticks', 0)
        ordered = []
        for direction in directions:
            if direction in ordered:
                raise ValueError('directions must not repeat')
            ordered.append(direction)
        if not ordered:
            raise ValueError('there must be at least one direction')
        self._directions = ordered
        self._green_ticks = green_ticks
        self._yellow_ticks = yellow_ticks
        self._elapsed = 0

    @staticmethod
    def _require_count(value, subject, least):
        if not isinstance(value, int) or isinstance(value, bool):
            raise ValueError('%s must be a whole number' % subject)
        if value < least:
            raise ValueError('%s must be at least %d' % (subject, least))

    def _require_direction(self, direction):
        if direction not in self._directions:
            raise ValueError('unknown direction')

    @property
    def _span(self):
        """Ticks one direction holds the junction for, green plus yellow."""
        return self._green_ticks + self._yellow_ticks

    @property
    def _period(self):
        return len(self._directions) * self._span

    def _phase(self):
        """Which direction holds the junction now, and on what colour."""
        position = self._elapsed % self._period
        holder = self._directions[position // self._span]
        within = position % self._span
        return holder, self.GREEN if within < self._green_ticks else self.YELLOW

    @staticmethod
    def _describe(direction, colour):
        return '%s %s' % (direction, colour)

    def tick(self):
        """Advance one tick and report the phase that tick lands on."""
        self._elapsed += 1
        return self._describe(*self._phase())

    def light(self, direction):
        self._require_direction(direction)
        holder, colour = self._phase()
        return colour if direction == holder else self.RED

    def green(self):
        holder, colour = self._phase()
        return holder if colour == self.GREEN else self.NOBODY

    def lights(self):
        holder, colour = self._phase()
        return [
            self._describe(direction, colour if direction == holder else self.RED)
            for direction in self._directions
        ]

    def elapsed(self):
        return self._elapsed

    def cycles(self):
        return self._elapsed // self._period

    def reset(self):
        dropped = self._elapsed
        self._elapsed = 0
        return dropped
