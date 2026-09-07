class DateRange:
    """A half open span of days, [start, end), that never changes.

    Half open is the whole trick. [1,4) and [4,9) are neighbours that do not
    overlap, so ranges tile a timeline with no off by one at every seam.
    """

    __slots__ = ('_start', '_end')

    def __init__(self, start, end):
        if not isinstance(start, int) or isinstance(start, bool):
            raise ValueError('start must be a whole day')
        if not isinstance(end, int) or isinstance(end, bool):
            raise ValueError('end must be a whole day')
        if end <= start:
            raise ValueError('end must be after start: %d..%d' % (start, end))
        object.__setattr__(self, '_start', start)
        object.__setattr__(self, '_end', end)

    def __setattr__(self, name, value):
        raise AttributeError('DateRange is immutable')

    @property
    def start(self):
        return self._start

    @property
    def end(self):
        return self._end

    def days(self):
        return self._end - self._start

    def contains(self, day):
        return self._start <= day < self._end

    def covers(self, other):
        return self._start <= other.start and other.end <= self._end

    def overlaps(self, other):
        # Two half open spans share a day exactly when each starts before the
        # other ends. Touching at a seam is not sharing.
        return self._start < other.end and other.start < self._end

    def touches(self, other):
        return self._end == other.start or other.end == self._start

    def intersect(self, other):
        start = max(self._start, other.start)
        end = min(self._end, other.end)
        return DateRange(start, end) if start < end else None

    def union(self, other):
        # A gap cannot be spanned by one range, so say so rather than
        # inventing days nobody asked for.
        if not (self.overlaps(other) or self.touches(other)):
            return None
        return DateRange(min(self._start, other.start), max(self._end, other.end))

    def difference(self, other):
        """What is left of this range once the other is taken out: 0, 1 or 2 pieces."""
        if not self.overlaps(other):
            return [DateRange(self._start, self._end)]
        pieces = []
        if self._start < other.start:
            pieces.append(DateRange(self._start, other.start))
        if other.end < self._end:
            pieces.append(DateRange(other.end, self._end))
        return pieces

    def shift(self, days):
        if not isinstance(days, int) or isinstance(days, bool):
            raise ValueError('days must be a whole number')
        return DateRange(self._start + days, self._end + days)

    @classmethod
    def merge_all(cls, ranges):
        """Fold overlapping and touching ranges into the fewest that cover the same days."""
        ordered = sorted(ranges, key=lambda r: (r.start, r.end))
        merged = []
        for span in ordered:
            if merged and (merged[-1].overlaps(span) or merged[-1].touches(span)):
                merged[-1] = merged[-1].union(span)
            else:
                merged.append(cls(span.start, span.end))
        return merged

    def format(self):
        return '[%d,%d)' % (self._start, self._end)

    def __eq__(self, other):
        if not isinstance(other, DateRange):
            return NotImplemented
        return self._start == other.start and self._end == other.end

    def __ne__(self, other):
        result = self.__eq__(other)
        return result if result is NotImplemented else not result

    def __hash__(self):
        return hash((self._start, self._end))

    def __repr__(self):
        return 'DateRange(%d, %d)' % (self._start, self._end)
