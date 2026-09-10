class Demand:
    """The queue on each approach.

    Held apart from the junction because it answers a different question. The
    junction knows who has the green; this knows who is waiting for it.
    """

    def __init__(self, directions):
        self._waiting = {direction: 0 for direction in directions}

    def knows(self, direction):
        return direction in self._waiting

    def add(self, direction):
        self._waiting[direction] += 1
        return self._waiting[direction]

    def count(self, direction):
        return self._waiting[direction]

    def serve(self, direction):
        """One vehicle leaves. A queue never goes below empty."""
        if self._waiting[direction]:
            self._waiting[direction] -= 1

    def anyone(self):
        return any(self._waiting.values())


class Intersection:
    """A junction that hands the green round, and the events that interrupt it.

    The phase is held, not derived: nothing past level 1 is a function of the
    clock. So the junction keeps what phase it is in and how much of it is
    left, and every event edits those two. Nothing fires on its own.
    """

    RED = 'red'
    YELLOW = 'yellow'
    GREEN = 'green'
    WALK = 'walk'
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
        self._green_ticks = green_ticks
        self._yellow_ticks = yellow_ticks
        self._directions = ordered
        self._demand = Demand(ordered)
        self._elapsed = 0
        self._index = 0
        self._phase = self.GREEN
        self._left = green_ticks
        self._pending = None
        self._walk_wanted = False

    @staticmethod
    def _require_count(value, subject, least):
        if not isinstance(value, int) or isinstance(value, bool):
            raise ValueError('%s must be a whole number' % subject)
        if value < least:
            raise ValueError('%s must be at least %d' % (subject, least))

    def _require_direction(self, direction):
        if not self._demand.knows(direction):
            raise ValueError('unknown direction')

    def _holder(self):
        return self._directions[self._index]

    def _colour(self, direction):
        if self._phase == self.WALK or direction != self._holder():
            return self.RED
        return self._phase

    def _next_index(self):
        """A booking wins, then demand steers, then plain order."""
        if self._pending is not None:
            index = self._pending
            self._pending = None
            return index
        count = len(self._directions)
        if self._demand.anyone():
            for step in range(1, count + 1):
                index = (self._index + step) % count
                if self._demand.count(self._directions[index]):
                    return index
        return (self._index + 1) % count

    def _advance(self):
        """Leave the phase that ran out. Branches are in priority order."""
        if self._phase == self.GREEN and self._yellow_ticks:
            self._phase = self.YELLOW
            self._left = self._yellow_ticks
            return
        if self._phase != self.WALK and self._walk_wanted:
            self._walk_wanted = False
            self._phase = self.WALK
            self._left = self._green_ticks
            return
        self._index = self._next_index()
        self._phase = self.GREEN
        self._left = self._green_ticks

    def tick(self):
        self._elapsed += 1
        if self._phase == self.GREEN:
            self._demand.serve(self._holder())
        self._left -= 1
        if self._left <= 0:
            self._advance()
        if self._phase == self.WALK:
            return '%s %s' % (self.NOBODY, self.WALK)
        return '%s %s' % (self._holder(), self._phase)

    def light(self, direction):
        self._require_direction(direction)
        return self._colour(direction)

    def green(self):
        return self._holder() if self._phase == self.GREEN else self.NOBODY

    def lights(self):
        return [
            '%s %s' % (direction, self._colour(direction))
            for direction in self._directions
        ]

    def elapsed(self):
        return self._elapsed

    def request(self, direction):
        """Book the next green for an emergency, and say when it arrives."""
        self._require_direction(direction)
        index = self._directions.index(direction)
        if self._phase == self.GREEN and index == self._index:
            return self._elapsed
        if self._phase == self.GREEN and not self._yellow_ticks:
            self._index = index  # no clearing time to serve, so swap now
            self._left = self._green_ticks
            return self._elapsed
        self._pending = index
        if self._phase == self.GREEN:
            self._phase = self.YELLOW
            self._left = self._yellow_ticks
        return self._elapsed + self._left

    def pending(self):
        if self._pending is None:
            return self.NOBODY
        return self._directions[self._pending]

    def arrive(self, direction):
        self._require_direction(direction)
        return self._demand.add(direction)

    def waiting(self, direction):
        self._require_direction(direction)
        return self._demand.count(direction)

    def press(self):
        """Ask for a crossing after this slot, and say when it opens."""
        if self._phase == self.WALK:
            return self._elapsed
        self._walk_wanted = True
        if self._phase == self.GREEN:
            return self._elapsed + self._left + self._yellow_ticks
        return self._elapsed + self._left

    def walk(self):
        return self._phase == self.WALK
