class Edit:
    """One change to a text: at `position`, `removed` came out and `inserted` went in.

    Every change this editor makes has that shape, so reversing one is the
    same edit with the two strings swapped.
    """

    def __init__(self, position: int, removed: str, inserted: str):
        self._position = position
        self._removed = removed
        self._inserted = inserted

    def changes_text(self) -> bool:
        return bool(self._removed or self._inserted)

    def apply(self, text: str) -> tuple:
        """The new text, and the cursor just after what went in."""
        end = self._position + len(self._removed)
        cursor = self._position + len(self._inserted)
        return text[:self._position] + self._inserted + text[end:], cursor

    def reversed(self) -> 'Edit':
        return Edit(self._position, self._inserted, self._removed)


class Document:
    """One document's text, cursor, selection and history.

    While a selection is active the cursor sits at its end, so the cursor
    before any change is always just after the characters it removed. That is
    what lets an edit put the cursor back without storing it.
    """

    def __init__(self) -> None:
        self._text = ''
        self._cursor = 0
        self._selection = None
        self._done = []
        self._undone = []

    @property
    def text(self) -> str:
        return self._text

    def selected(self) -> str:
        if self._selection is None:
            return ''
        start, end = self._selection
        return self._text[start:end]

    def move(self, position: int) -> None:
        self._selection = None
        self._cursor = self._clamp(position)

    def select(self, start: int, end: int) -> str:
        start, end = self._clamp(start), self._clamp(end)
        self._cursor = end
        self._selection = (start, end) if start < end else None
        return self.selected()

    def insert(self, text: str) -> None:
        start, end = self._selection or (self._cursor, self._cursor)
        self._change(start, end, text)

    def backspace(self, count: int) -> None:
        start, end = self._selection or (max(0, self._cursor - count), self._cursor)
        self._change(start, end, '')

    def cut(self) -> str:
        removed = self.selected()
        if self._selection is not None:
            self._change(*self._selection, '')
        return removed

    def undo(self) -> None:
        if self._done:
            edit = self._done.pop()
            self._apply(edit.reversed())
            self._undone.append(edit)

    def redo(self) -> None:
        if self._undone:
            edit = self._undone.pop()
            self._apply(edit)
            self._done.append(edit)

    def _change(self, start: int, end: int, inserted: str) -> None:
        """The one place the text changes on request, so the one place history is kept."""
        edit = Edit(start, self._text[start:end], inserted)
        if not edit.changes_text():
            return
        self._apply(edit)
        self._done.append(edit)
        self._undone.clear()

    def _apply(self, edit: Edit) -> None:
        self._text, self._cursor = edit.apply(self._text)
        self._selection = None

    def _clamp(self, position: int) -> int:
        return max(0, min(position, len(self._text)))


class TextEditor:
    """The documents by name, which one is active, and the clipboard they share."""

    def __init__(self) -> None:
        self._documents = {'main': Document()}
        self._active = self._documents['main']
        self._clipboard = ''

    def append(self, text: str) -> str:
        self._active.insert(text)
        return self._active.text

    def move(self, position: int) -> str:
        self._active.move(position)
        return self._active.text

    def delete(self, count: int) -> str:
        self._active.backspace(count)
        return self._active.text

    def select(self, start: int, end: int) -> str:
        return self._active.select(start, end)

    def copy(self) -> str:
        selected = self._active.selected()
        if selected:
            self._clipboard = selected
        return self._clipboard

    def cut(self) -> str:
        removed = self._active.cut()
        if removed:
            self._clipboard = removed
        return self._active.text

    def paste(self) -> str:
        if self._clipboard:
            self._active.insert(self._clipboard)
        return self._active.text

    def undo(self) -> str:
        self._active.undo()
        return self._active.text

    def redo(self) -> str:
        self._active.redo()
        return self._active.text

    def create(self, name: str) -> bool:
        if name in self._documents:
            return False
        self._documents[name] = Document()
        return True

    def switch(self, name: str) -> bool:
        document = self._documents.get(name)
        if document is None:
            return False
        self._active = document
        return True
