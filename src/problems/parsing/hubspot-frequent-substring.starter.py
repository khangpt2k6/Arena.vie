# ---- level 1 ----------------------------------------------------------
def most_frequent(text: str, k: int) -> str:
    """The most frequent length-k substring, ties to the earliest first occurrence."""
    raise NotImplementedError


# ---- level 2 ----------------------------------------------------------
def top_frequent(text: str, k: int, n: int) -> list[str]:
    raise NotImplementedError


# ---- level 3 ----------------------------------------------------------
class SubstringStream:
    """The same questions over a text that keeps growing."""

    def __init__(self, text: str = '') -> None:
        raise NotImplementedError

    def add(self, chunk: str) -> int:
        raise NotImplementedError

    def leader(self, k: int) -> str:
        raise NotImplementedError

    def ranking(self, k: int, n: int) -> list[str]:
        raise NotImplementedError
