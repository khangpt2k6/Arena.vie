class UndergroundSystem:
    """Tracks card check ins and check outs, and the average trip time per route."""

    def __init__(self) -> None:
        raise NotImplementedError

    def check_in(self, card_id: int, station: str, t: int) -> bool:
        """False, changing nothing, if the card is already checked in."""
        raise NotImplementedError

    def check_out(self, card_id: int, station: str, t: int) -> bool:
        """False, changing nothing, if the card is not checked in."""
        raise NotImplementedError

    def average_time(self, start: str, end: str) -> float | None:
        """Average time of the finished trips from start to end, or None if there are none."""
        raise NotImplementedError

    # ---- level 2 ----------------------------------------------------------
    def recent_average(self, start: str, end: str, k: int) -> float | None:
        """Average time of the last k finished trips on this route."""
        raise NotImplementedError
