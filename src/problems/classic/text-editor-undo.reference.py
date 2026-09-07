class Document:
    """Holds the contents and the cursor. It knows nothing about undo."""

    def __init__(self):
        self.text = ""
        self.cursor = 0

    def clamp(self, position):
        return max(0, min(int(position), len(self.text)))

    def insert(self, position, chunk):
        self.text = self.text[:position] + chunk + self.text[position:]

    def remove(self, position, length):
        cut = self.text[position:position + length]
        self.text = self.text[:position] + self.text[position + length:]
        return cut


class Command:
    """A change that can be applied and reversed."""

    def apply(self, document):
        raise NotImplementedError

    def revert(self, document):
        raise NotImplementedError


class TypeCommand(Command):
    def __init__(self, chunk, cursor_before):
        self._chunk = chunk
        self._cursor_before = cursor_before

    def apply(self, document):
        document.insert(self._cursor_before, self._chunk)
        document.cursor = self._cursor_before + len(self._chunk)

    def revert(self, document):
        document.remove(self._cursor_before, len(self._chunk))
        document.cursor = self._cursor_before


class DeleteCommand(Command):
    """Backspace from the cursor. Keeps the removed span so it can restore it."""

    def __init__(self, cursor_before, count):
        self._cursor_before = cursor_before
        self._count = min(count, cursor_before)
        self._removed = ""

    @property
    def start(self):
        return self._cursor_before - self._count

    def apply(self, document):
        self._removed = document.remove(self.start, self._count)
        document.cursor = self.start

    def revert(self, document):
        document.insert(self.start, self._removed)
        document.cursor = self._cursor_before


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
        # Moving the cursor is not a content change, so it stays out of history.
        self._document.cursor = self._document.clamp(position)
        return self.text()

    def type(self, chunk):
        return self._run(TypeCommand(chunk, self._document.cursor))

    def delete(self, count):
        return self._run(DeleteCommand(self._document.cursor, int(count)))

    def _run(self, command):
        command.apply(self._document)
        self._done.append(command)
        self._undone.clear()
        return self.text()

    def undo(self):
        if self._done:
            command = self._done.pop()
            command.revert(self._document)
            self._undone.append(command)
        return self.text()

    def redo(self):
        if self._undone:
            command = self._undone.pop()
            command.apply(self._document)
            self._done.append(command)
        return self.text()
