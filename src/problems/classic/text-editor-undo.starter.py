class Document:
    """Holds the contents and the cursor. It knows nothing about undo."""

    def __init__(self):
        self.text = ""
        self.cursor = 0

    def clamp(self, position):
        raise NotImplementedError

    def insert(self, position, chunk):
        raise NotImplementedError

    def remove(self, position, length):
        """Remove and return the span that was cut."""
        raise NotImplementedError


class Command:
    """A change that can be applied and reversed."""

    def apply(self, document):
        raise NotImplementedError

    def revert(self, document):
        raise NotImplementedError


class TypeCommand(Command):
    def __init__(self, chunk, cursor_before):
        self.chunk = chunk
        self.cursor_before = cursor_before

    def apply(self, document):
        raise NotImplementedError

    def revert(self, document):
        raise NotImplementedError


class DeleteCommand(Command):
    def __init__(self, cursor_before, count):
        self.cursor_before = cursor_before
        self.count = min(count, cursor_before)
        self.removed = ""

    def apply(self, document):
        raise NotImplementedError

    def revert(self, document):
        raise NotImplementedError


class TextEditor:
    def __init__(self):
        self._document = Document()
        self._done = []
        self._undone = []

    def text(self):
        return self._document.text

    def cursor(self):
        return self._document.cursor

    def move(self, position):
        raise NotImplementedError

    def type(self, chunk):
        raise NotImplementedError

    def delete(self, count):
        raise NotImplementedError

    def undo(self):
        raise NotImplementedError

    def redo(self):
        raise NotImplementedError
