from fractions import Fraction

DIGITS = frozenset('0123456789')
FIELDS = ('service', 'path', 'status', 'latency_ms')


def parse_fields(line):
    """(service, path, status, latency) for a good line, or None for a bad one.

    Tokens without an '=' (the timestamp) and fields with any other key are
    skipped. A needed key given twice makes the line bad, because there is no
    way to tell which of the two values is the real one.
    """
    found = {}
    for token in line.split():
        key, sep, value = token.partition('=')
        if not sep or key not in FIELDS:
            continue
        if key in found:
            return None
        found[key] = value
    if len(found) < len(FIELDS):
        return None
    status, latency = found['status'], found['latency_ms']
    if not found['service'] or not found['path']:
        return None
    if len(status) != 3 or not is_digits(status) or not 100 <= int(status) <= 599:
        return None
    if not is_digits(latency):
        return None
    return found['service'], found['path'], int(status), int(latency)


def is_digits(text):
    """str.isdigit is too generous: it also accepts characters like '²'."""
    return text != '' and all(ch in DIGITS for ch in text)


class LogAggregator:
    """Running totals per service, per path and per status class.

    A line is parsed once, on the way in, and only its numbers are kept. No
    query ever goes back over the raw lines.
    """

    def __init__(self):
        self._services = {}   # service -> [error lines, all lines]
        self._paths = {}      # path -> [latency total, line count]
        self._classes = {}    # '2xx' -> line count
        self._rejected = 0

    def ingest(self, line):
        if not line.strip():
            return False      # blank: skipped, but not a rejection
        fields = parse_fields(line)
        if fields is None:
            self._rejected += 1
            return False
        service, path, status, latency = fields
        counts = self._services.setdefault(service, [0, 0])
        counts[0] += 1 if status >= 500 else 0
        counts[1] += 1
        totals = self._paths.setdefault(path, [0, 0])
        totals[0] += latency
        totals[1] += 1
        label = '%dxx' % (status // 100)
        self._classes[label] = self._classes.get(label, 0) + 1
        return True

    def error_rate(self, service):
        counts = self._services.get(service)
        if counts is None:
            return None
        errors, lines = counts
        return errors / lines

    def slowest_paths(self, k):
        # Fraction keeps the averages exact, so two paths tie only when their
        # averages really are equal. Ties then fall to the path name.
        def rank(path):
            total, count = self._paths[path]
            return (-Fraction(total, count), path)

        return sorted(self._paths, key=rank)[:k]

    def status_counts(self):
        return dict(self._classes)

    def rejected(self):
        return self._rejected
