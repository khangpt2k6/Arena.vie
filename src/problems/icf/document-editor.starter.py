class TextEditor:
    def __init__(self) -> None:
        raise NotImplementedError

    # ---- level 1 ----------------------------------------------------------
    def append(self, text: str) -> str:
        raise NotImplementedError

    def move(self, position: int) -> str:
        raise NotImplementedError

    def delete(self, count: int) -> str:
        raise NotImplementedError

    # ---- level 2 ----------------------------------------------------------
    def select(self, start: int, end: int) -> str:
        raise NotImplementedError

    def copy(self) -> str:
        raise NotImplementedError

    def cut(self) -> str:
        raise NotImplementedError

    def paste(self) -> str:
        raise NotImplementedError

    # ---- level 3 ----------------------------------------------------------
    def undo(self) -> str:
        raise NotImplementedError

    def redo(self) -> str:
        raise NotImplementedError

    # ---- level 4 ----------------------------------------------------------
    def create(self, name: str) -> bool:
        raise NotImplementedError

    def switch(self, name: str) -> bool:
        raise NotImplementedError
