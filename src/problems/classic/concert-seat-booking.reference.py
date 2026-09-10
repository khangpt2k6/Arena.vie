class BoxOffice:
    """Seats for one show, where a seat is never sold to two people.

    A hold is a claim with an expiry rather than a timer. Nothing sweeps: a
    hold is live only when the time being asked about is still before its
    expiry, so an abandoned basket costs nothing and frees its seat by simply
    being asked about later.
    """

    FREE = '.'
    HELD = 'h'
    BOOKED = 'B'
    LIMIT = 26

    def __init__(self, rows, per_row, price, hold_ticks):
        self._require_count(rows, 'rows', 1)
        self._require_count(per_row, 'seats per row', 1)
        self._require_count(price, 'price', 0)
        self._require_count(hold_ticks, 'hold ticks', 1)
        if rows > self.LIMIT:
            raise ValueError('rows must be at most 26')
        self._rows = rows
        self._per_row = per_row
        self._price = price
        self._hold_ticks = hold_ticks
        # seat -> (holder, expires_at), and seat -> holder once paid for.
        self._holds = {}
        self._booked = {}
        self._revenue = 0

    @staticmethod
    def _require_count(value, subject, least):
        if not isinstance(value, int) or isinstance(value, bool):
            raise ValueError('%s must be a whole number' % subject)
        if value < least:
            raise ValueError('%s must be at least %d' % (subject, least))

    def _require_seat(self, seat):
        if seat not in self._labels():
            raise ValueError('unknown seat')

    @staticmethod
    def _require_holder(holder):
        if not holder:
            raise ValueError('holder must not be empty')

    @staticmethod
    def _require_time(at):
        if not isinstance(at, int) or isinstance(at, bool):
            raise ValueError('time must be a whole number')
        if at < 0:
            raise ValueError('time must not be negative')

    def _labels(self):
        return [
            chr(ord('A') + row) + str(seat + 1)
            for row in range(self._rows)
            for seat in range(self._per_row)
        ]

    def _live_hold(self, seat, at):
        """The hold on `seat` that has not run out by `at`, if there is one."""
        entry = self._holds.get(seat)
        # Half open: a hold that expires exactly now is already gone.
        if entry is None or entry[1] <= at:
            return None
        return entry

    def _check(self, seat, holder, at):
        self._require_seat(seat)
        self._require_holder(holder)
        self._require_time(at)

    def hold(self, seat, holder, at):
        """Claim a seat until `hold_ticks` from now, and report the expiry."""
        self._check(seat, holder, at)
        if seat in self._booked:
            raise ValueError('seat is already booked')
        live = self._live_hold(seat, at)
        if live is not None and live[0] != holder:
            raise ValueError('seat is held by someone else')
        expires = at + self._hold_ticks
        self._holds[seat] = (holder, expires)
        return expires

    def confirm(self, seat, holder, at):
        """Turn your own live hold into a sale, and report what it cost."""
        self._check(seat, holder, at)
        if seat in self._booked:
            raise ValueError('seat is already booked')
        live = self._live_hold(seat, at)
        if live is None or live[0] != holder:
            raise ValueError('no live hold to confirm')
        del self._holds[seat]
        self._booked[seat] = holder
        self._revenue += self._price
        return self._price

    def release(self, seat, holder, at):
        self._check(seat, holder, at)
        live = self._live_hold(seat, at)
        if live is None or live[0] != holder:
            return False
        del self._holds[seat]
        return True

    def status(self, seat, at):
        self._require_seat(seat)
        self._require_time(at)
        if seat in self._booked:
            return 'booked'
        return 'held' if self._live_hold(seat, at) else 'free'

    def seats_of(self, holder, at):
        self._require_holder(holder)
        self._require_time(at)
        mine = []
        for seat in self._labels():
            live = self._live_hold(seat, at)
            held = live is not None and live[0] == holder
            if held or self._booked.get(seat) == holder:
                mine.append(seat)
        return mine

    def available(self, at):
        self._require_time(at)
        return sum(
            1
            for seat in self._labels()
            if seat not in self._booked and self._live_hold(seat, at) is None
        )

    def revenue(self):
        return self._revenue

    def rows(self, at):
        self._require_time(at)
        plan = []
        for row in range(self._rows):
            letter = chr(ord('A') + row)
            marks = ''.join(
                self._mark(letter + str(seat + 1), at) for seat in range(self._per_row)
            )
            plan.append('%s %s' % (letter, marks))
        return plan

    def _mark(self, seat, at):
        if seat in self._booked:
            return self.BOOKED
        return self.HELD if self._live_hold(seat, at) else self.FREE
