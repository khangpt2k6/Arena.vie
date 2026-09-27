from datetime import date, timedelta


class SystemClock:
    """The real date. Used when the library runs for real."""

    def today(self) -> date:
        return date.today()


class FixedClock:
    """A clock that only moves when told to. Used by the tests."""

    def __init__(self, start: date):
        self._today = start

    def today(self) -> date:
        return self._today

    def advance(self, days: int) -> None:
        self._today += timedelta(days=days)
