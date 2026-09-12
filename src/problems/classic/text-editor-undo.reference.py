class TextEditor:
    """One document, one cursor, and a list of the edits that got it here.

    An edit is a replaced span: the position it happened at, the text that was
    there before, and the text that is there now. Undo is the same span applied
    with those two swapped, so typing and deleting share one mutator.
    """

    def __init__(self):
        self._text = ""
        self._cursor = 0
        self._done = []
        self._undone = []

    def text(self):
        return self._text

    def cursor(self):
        return self._cursor

    def move(self, position):
        # Moving the caret is not a content change, so it stays out of history.
        self._cursor = max(0, min(int(position), len(self._text)))
        return self._text

    def type(self, chunk):
        return self._record(self._cursor, "", chunk)

    def delete(self, count):
        count = max(0, min(int(count), self._cursor))
        start = self._cursor - count
        return self._record(start, self._text[start:self._cursor], "")

    def _record(self, position, before, after):
        self._splice(position, before, after)
        self._done.append((position, before, after))
        self._undone.clear()          # a new edit invalidates the redo branch
        return self._text

    def _splice(self, position, old, new):
        """Swap one span of the document and leave the caret after the new text."""
        self._text = self._text[:position] + new + self._text[position + len(old):]
        self._cursor = position + len(new)

    def undo(self):
        if self._done:
            edit = self._done.pop()
            position, before, after = edit
            self._splice(position, after, before)   # swapped, so the caret lands where it started
            self._undone.append(edit)
        return self._text

    def redo(self):
        if self._undone:
            edit = self._undone.pop()
            position, before, after = edit
            self._splice(position, before, after)
            self._done.append(edit)
        return self._text
