class SubstringCounter:
    """Answers which substrings of a text occur most often."""

    def __init__(self, text: str = '') -> None:
        raise NotImplementedError

    # ---- level 1 ----------------------------------------------------------
    def most_frequent(self, k: int) -> str:
        """The most frequent length-k substring, ties to the earliest first occurrence."""
        raise NotImplementedError

    # ---- level 2 ----------------------------------------------------------
    def top(self, k: int, n: int) -> list[str]:
        raise NotImplementedError

    # ---- level 3 ----------------------------------------------------------
    def add(self, chunk: str) -> int:
        raise NotImplementedError
