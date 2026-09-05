class TextEditor:
    def __init__(self):
        raise NotImplementedError

    def text(self):
        raise NotImplementedError

    def cursor(self):
        raise NotImplementedError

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
