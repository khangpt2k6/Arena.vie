class Document:
    """Holds the contents and the cursor. It knows nothing about undo."""

    def __init__(self) -> None:
        self.text = ''
        self.cursor = 0

    def insert(self, position: int, chunk: str) -> None:
        raise NotImplementedError

    def remove(self, position: int, length: int) -> str:
        """Remove and return the span that was cut."""
        raise NotImplementedError


class TextEditor:
    def __init__(self) -> None:
        raise NotImplementedError

    def text(self) -> str:
        raise NotImplementedError

    def cursor(self) -> int:
        raise NotImplementedError

    def move(self, position: int) -> str:
        raise NotImplementedError

    def type(self, chunk: str) -> str:
        raise NotImplementedError

    def delete(self, count: int) -> str:
        raise NotImplementedError

    def undo(self) -> str:
        raise NotImplementedError

    def redo(self) -> str:
        raise NotImplementedError
