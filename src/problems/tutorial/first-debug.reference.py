# One entry per bug you fix: (function or method name, one line on the root cause)
# Methods are written Class.method, for example ('WordCount.count', 'why').
BUGS = [
    ('WordCount.count', 'looked the word up as typed, so a capital letter missed'),
    ('WordCount.top', 'ranked by count alone, so words that tie came out in any order'),
]


class WordCount:
    """Counts words across lines of text, case insensitively.

    Small on purpose. A first debugging round should be about the method, not
    about holding a design in your head at the same time.
    """

    def __init__(self):
        self._counts = {}
        self._lines = 0

    def add_line(self, line):
        """Count every word on the line. Return how many distinct words are known."""
        self._lines += 1
        for word in line.split():
            key = word.lower()
            self._counts[key] = self._counts.get(key, 0) + 1
        return len(self._counts)

    def count(self, word):
        """How many times that word was seen, whatever case it is typed in."""
        return self._counts.get(word.lower(), 0)

    def lines(self):
        """How many lines were added."""
        return self._lines

    def total(self):
        """How many words were seen in all, counting repeats."""
        return sum(self._counts.values())

    def distinct(self):
        """How many different words are known."""
        return len(self._counts)

    def top(self, size):
        """The most common words, most first. Words that tie go alphabetically."""
        ranked = sorted(self._counts.items(), key=lambda item: (-item[1], item[0]))
        return [word for word, _seen in ranked[:size]]
