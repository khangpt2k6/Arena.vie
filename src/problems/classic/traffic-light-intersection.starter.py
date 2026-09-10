class Intersection:
    """A junction where at most one direction ever holds green."""

    RED = 'red'
    YELLOW = 'yellow'
    GREEN = 'green'
    NOBODY = '-'

    def __init__(self, green_ticks: int, yellow_ticks: int, directions: list[str]) -> None:
        raise NotImplementedError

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

    def cycles(self) -> int:
        raise NotImplementedError

    def reset(self) -> int:
        raise NotImplementedError
