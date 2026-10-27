"""Which salary is in force on a given day."""


def rate_on(history, day):
    """The annual salary in cents on `day`: the latest change effective on or before it."""
    current = None
    for change in sorted(history, key=lambda change: change.effective):
        if change.effective <= day:
            current = change
    if current is None:
        raise ValueError("no salary in force on %s" % day.isoformat())
    return current.annual


def segments(history, first, last):
    """[first, last] cut at every salary change that starts inside it.

    Each piece is an inclusive (start, end) pair with one salary in force for
    the whole of it.
    """
    cuts = sorted({change.effective for change in history if first < change.effective <= last})
    pieces = []
    start = first
    for cut in cuts:
        pieces.append((start, cut.fromordinal(cut.toordinal() - 1)))
        start = cut
    pieces.append((start, last))
    return pieces
