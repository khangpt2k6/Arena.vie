class BoxOffice:
    """Seats for one show, where a seat is never sold twice."""

    MARKS = {'free': '.', 'held': 'h', 'booked': 'B'}
    MAX_ROWS = 26

    def __init__(self, rows: int, per_row: int, price: int, hold_ticks: int) -> None:
        raise NotImplementedError

    def hold(self, seat: str, holder: str, at: int) -> int:
        """Claim a seat for holder, and return at + hold_ticks."""
        raise NotImplementedError

    def confirm(self, seat: str, holder: str, at: int) -> int:
        """Turn your own hold into a sale, and return the price paid."""
        raise NotImplementedError

    def release(self, seat: str, holder: str, at: int) -> bool:
        """Drop your own hold. True if one was dropped."""
        raise NotImplementedError

    def status(self, seat: str, at: int) -> str:
        """'free', 'held' or 'booked'."""
        raise NotImplementedError

    def seats_of(self, holder: str, at: int) -> list[str]:
        """Seats holder has booked or holds, in seating order."""
        raise NotImplementedError

    def available(self, at: int) -> int:
        """How many seats are free."""
        raise NotImplementedError

    def revenue(self) -> int:
        """price times the number of seats sold."""
        raise NotImplementedError

    def rows(self, at: int) -> list[str]:
        """One line per row, for example 'A .hB'."""
        raise NotImplementedError
