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
