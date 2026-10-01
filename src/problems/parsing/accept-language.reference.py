import string

LETTERS = frozenset(string.ascii_letters)
LETTERS_AND_DIGITS = LETTERS | frozenset(string.digits)
BLANKS = ' \t'


def is_language_range(text):
    """'*', or subtags joined by '-': letters first, then letters or digits."""
    if text == '*':
        return True
    first, *rest = text.split('-')
    return _subtag(first, LETTERS) and all(_subtag(part, LETTERS_AND_DIGITS) for part in rest)


def _subtag(text, allowed):
    return 1 <= len(text) <= 8 and all(ch in allowed for ch in text)


def parse_q(text):
    """The q value as a float, or None when it is not 0, 1, 0.ddd or 1.000."""
    whole, dot, fraction = text.partition('.')
    if whole not in ('0', '1'):
        return None
    if dot and not (1 <= len(fraction) <= 3 and all(ch in string.digits for ch in fraction)):
        return None
    if whole == '1' and fraction.strip('0'):
        return None       # above 1, like 1.5 or 1.001
    return float(text)


class LanguageMatcher:
    """Matches Accept-Language headers against a fixed list of supported tags.

    Parsing and matching are kept apart. parse only decides what the header
    says, and match only decides what to do with it, so a malformed part is
    dropped in one place and never reaches the matching rules.
    """

    def __init__(self, supported):
        self._supported = list(supported)

    def parse(self, header):
        parsed = []
        for part in header.split(','):
            entry = self._parse_part(part)
            if entry is not None:
                parsed.append(entry)
        return parsed

    def match(self, header):
        ranges = self.parse(header)
        named = [tag for tag, _ in ranges if tag != '*']
        # sorted is stable, so parts with equal q keep their header order.
        ordered = sorted(ranges, key=lambda entry: -entry[1])
        result = []
        taken = set()
        for tag, q in ordered:
            if q == 0:
                continue          # not acceptable: adds nothing
            for candidate in self._supported:
                if candidate not in taken and self._wants(tag, candidate, named):
                    result.append(candidate)
                    taken.add(candidate)
        return result

    def _parse_part(self, part):
        """(tag in lower case, q) for one comma separated part, or None."""
        pieces = [piece.strip(BLANKS) for piece in part.split(';')]
        tag = pieces[0]
        if not is_language_range(tag) or len(pieces) > 2:
            return None
        if len(pieces) == 1:
            return (tag.lower(), 1.0)
        key, sep, value = pieces[1].partition('=')
        if not sep or key.strip(BLANKS).lower() != 'q':
            return None
        q = parse_q(value.strip(BLANKS))
        if q is None:
            return None
        return (tag.lower(), q)

    def _wants(self, tag, candidate, named):
        """Whether the part `tag` asks for the supported tag `candidate`."""
        if tag == '*':
            # The wildcard only stands in for tags no other part names.
            return not any(self._covers(other, candidate) for other in named)
        return self._covers(tag, candidate)

    @staticmethod
    def _covers(tag, candidate):
        lowered = candidate.lower()
        return lowered == tag or lowered.startswith(tag + '-')
