from library.errors import LoanError


class Catalog:
    """Every book the library owns, and how many copies are on the shelf."""

    def __init__(self):
        self._titles: dict[str, str] = {}
        self._available: dict[str, int] = {}

    def add_book(self, isbn: str, title: str, copies: int = 1) -> None:
        self._titles[isbn] = title
        self._available[isbn] = self._available.get(isbn, 0) + copies

    def title(self, isbn: str) -> str:
        self._require(isbn)
        return self._titles[isbn]

    def available(self, isbn: str) -> int:
        self._require(isbn)
        return self._available[isbn]

    def take(self, isbn: str) -> None:
        """Take one copy off the shelf."""
        self._require(isbn)
        if self._available[isbn] == 0:
            raise LoanError("no copies left")
        self._available[isbn] -= 1

    def put_back(self, isbn: str) -> None:
        """Put one copy back on the shelf."""
        self._require(isbn)
        self._available[isbn] += 1

    def _require(self, isbn: str) -> None:
        if isbn not in self._titles:
            raise LoanError(f"unknown book: {isbn}")
