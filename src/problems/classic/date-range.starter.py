class DateRange:
    """A half open span of days, [start, end), that never changes.

    Every operation returns a new DateRange rather than editing this one.
    """

    def __init__(self, start, end):
        raise NotImplementedError

    @property
    def start(self):
        raise NotImplementedError

    @property
    def end(self):
        raise NotImplementedError

    def days(self):
        raise NotImplementedError

    def contains(self, day):
        raise NotImplementedError

    def covers(self, other):
        raise NotImplementedError

    def overlaps(self, other):
        raise NotImplementedError

    def touches(self, other):
        raise NotImplementedError

    def intersect(self, other):
        raise NotImplementedError

    def union(self, other):
        raise NotImplementedError

    def difference(self, other):
        raise NotImplementedError

    def shift(self, days):
        raise NotImplementedError

    @classmethod
    def merge_all(cls, ranges):
        raise NotImplementedError

    def format(self):
        raise NotImplementedError

    def __eq__(self, other):
        raise NotImplementedError

    def __hash__(self):
        raise NotImplementedError
