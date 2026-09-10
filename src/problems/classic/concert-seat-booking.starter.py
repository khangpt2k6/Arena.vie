class BoxOffice:
    """Seats for one show, where a seat is never sold to two people."""

    FREE = '.'
    HELD = 'h'
    BOOKED = 'B'
    LIMIT = 26

    def __init__(self, rows: int, per_row: int, price: int, hold_ticks: int) -> None:
        raise NotImplementedError

    def hold(self, seat: str, holder: str, at: int) -> int:
        """Claim a seat until hold_ticks from now, and report the expiry."""
        raise NotImplementedError

    def confirm(self, seat: str, holder: str, at: int) -> int:
        """Turn your own live hold into a sale, and report what it cost."""
        raise NotImplementedError

    def release(self, seat: str, holder: str, at: int) -> bool:
        raise NotImplementedError

    def status(self, seat: str, at: int) -> str:
        raise NotImplementedError

    def seats_of(self, holder: str, at: int) -> list[str]:
        raise NotImplementedError

    def available(self, at: int) -> int:
        raise NotImplementedError

    def revenue(self) -> int:
        raise NotImplementedError

    def rows(self, at: int) -> list[str]:
        raise NotImplementedError
