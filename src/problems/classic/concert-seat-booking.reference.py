class BoxOffice:
    """Seats for one show, where a seat is never sold twice.

    A hold and a sale are two different claims, so they live in two dicts.
    A seat in neither is free, so free needs no storage. A hold keeps its end
    tick and is never swept away: it counts only while the tick being asked
    about is before that end, so a hold that runs out frees its seat without
    anything being written.
    """

    MARKS = {'free': '.', 'held': 'h', 'booked': 'B'}
    MAX_ROWS = 26

    def __init__(self, rows, per_row, price, hold_ticks):
        if rows > self.MAX_ROWS:
            raise ValueError('rows must be at most 26')
        self._letters = [chr(ord('A') + row) for row in range(rows)]
        self._per_row = per_row
        # Every label in seating order, plus a set for the unknown seat check.
        self._seats = [self._label(letter, number)
                       for letter in self._letters
                       for number in range(1, per_row + 1)]
        self._known = set(self._seats)
        self._price = price
        self._hold_ticks = hold_ticks
        self._holds = {}    # seat -> (holder, end tick)
        self._booked = {}   # seat -> holder, forever
        self._revenue = 0

    @staticmethod
    def _label(letter, number):
        return letter + str(number)

    def _require_seat(self, seat):
        if seat not in self._known:
            raise ValueError('unknown seat')

    def _holder(self, seat, at):
        """Who holds `seat` at tick `at`, or None. A hold is gone at its end tick."""
        entry = self._holds.get(seat)
        if entry is None or entry[1] <= at:
            return None
        return entry[0]

    def _state(self, seat, at):
        if seat in self._booked:
            return 'booked'
        return 'free' if self._holder(seat, at) is None else 'held'

    def hold(self, seat, holder, at):
        """Claim a seat until at + hold_ticks, and return that end tick."""
        self._require_seat(seat)
        if seat in self._booked:
            raise ValueError('seat is already booked')
        current = self._holder(seat, at)
        if current is not None and current != holder:
            raise ValueError('seat is held by someone else')
        end = at + self._hold_ticks
        self._holds[seat] = (holder, end)
        return end

    def confirm(self, seat, holder, at):
        """Turn your own hold into a sale, and return the price paid."""
        self._require_seat(seat)
        if seat in self._booked:
            raise ValueError('seat is already booked')
        if self._holder(seat, at) != holder:
            raise ValueError('no live hold to confirm')
        del self._holds[seat]
        self._booked[seat] = holder
        self._revenue += self._price
        return self._price

    def release(self, seat, holder, at):
        self._require_seat(seat)
        # A booked seat has no hold left, so this also refuses to undo a sale.
        if self._holder(seat, at) != holder:
            return False
        del self._holds[seat]
        return True

    def status(self, seat, at):
        self._require_seat(seat)
        return self._state(seat, at)

    def seats_of(self, holder, at):
        return [
            seat for seat in self._seats
            if self._booked.get(seat) == holder or self._holder(seat, at) == holder
        ]

    def available(self, at):
        return sum(1 for seat in self._seats if self._state(seat, at) == 'free')

    def revenue(self):
        return self._revenue

    def rows(self, at):
        return [
            letter + ' ' + ''.join(
                self.MARKS[self._state(self._label(letter, number), at)]
                for number in range(1, self._per_row + 1)
            )
            for letter in self._letters
        ]
