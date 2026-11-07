class BrowserHistory:
    """One list of pages and the index of the current one.

    Pages before the index are the back pages and pages after it are the
    forward pages. visit is the only method that changes the list: it cuts
    the list right after the index, appends, and drops the oldest page when
    the list is over the limit. back and forward only move the index, clamped
    to the ends of the list.
    """

    def __init__(self, homepage, limit=None):
        self._pages = [homepage]
        self._index = 0
        self._limit = limit

    def visit(self, url):
        del self._pages[self._index + 1:]
        self._pages.append(url)
        self._index += 1
        if self._limit is not None and len(self._pages) > self._limit:
            # Every page shifts one place left, so the index moves with them.
            del self._pages[0]
            self._index -= 1

    def back(self, steps):
        self._index = max(0, self._index - steps)
        return self.current()

    def forward(self, steps):
        self._index = min(len(self._pages) - 1, self._index + steps)
        return self.current()

    def current(self):
        return self._pages[self._index]

    def can_forward(self):
        return self._index < len(self._pages) - 1
