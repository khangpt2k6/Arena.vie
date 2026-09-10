class Intersection:
    """A junction that hands the green round, and the events that interrupt it."""

    RED = 'red'
    YELLOW = 'yellow'
    GREEN = 'green'
    NOBODY = '-'

    def __init__(self, green_ticks: int, yellow_ticks: int, directions: list[str]) -> None:
        raise NotImplementedError

    # ---- level 1 ----------------------------------------------------------
    def tick(self) -> str:
        raise NotImplementedError

    def light(self, direction: str) -> str:
        raise NotImplementedError

    def green(self) -> str:
        raise NotImplementedError

    def lights(self) -> list[str]:
        raise NotImplementedError

    def elapsed(self) -> int:
        raise NotImplementedError

    # ---- level 2 ----------------------------------------------------------
    def request(self, direction: str) -> int:
        raise NotImplementedError

    def pending(self) -> str:
        raise NotImplementedError

    # ---- level 3 ----------------------------------------------------------
    def arrive(self, direction: str) -> int:
        raise NotImplementedError

    def waiting(self, direction: str) -> int:
        raise NotImplementedError

    # ---- level 4 ----------------------------------------------------------
    def press(self) -> int:
        raise NotImplementedError

    def walk(self) -> bool:
        raise NotImplementedError
