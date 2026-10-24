# Phone keypad words three ways: scan the list once for one number, build an
# index from digit string to words so many numbers cost one lookup each, then
# keep that index current while words are added and removed.
from typing import List

_KEYPAD = {
    '2': 'abc', '3': 'def', '4': 'ghi', '5': 'jkl',
    '6': 'mno', '7': 'pqrs', '8': 'tuv', '9': 'wxyz',
}
_DIGIT_OF = {letter: digit for digit, letters in _KEYPAD.items() for letter in letters}


def _digits(word):
    """The number you would dial to type word on a phone keypad."""
    return ''.join(_DIGIT_OF[letter] for letter in word)


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def wordsFor(self, knownWords: List[str], phoneNumber: str) -> List[str]:
        # Turn each word into digits, never the digits into letters. A word
        # costs its own length; the letters of an n digit number are up to
        # 4^n strings.
        return [
            word for word in knownWords
            if len(word) == len(phoneNumber) and _digits(word) == phoneNumber
        ]


# ---- level 2 ----------------------------------------------------------
class PhoneWords:
    """Digit string -> the words that dial it, built once.

    Each bucket is a dict used as an ordered set: it keeps the words in the
    order they were added and removes one in O(1).
    """

    def __init__(self, knownWords: List[str]):
        self._by_number = {}
        for word in knownWords:
            self.addWord(word)

    def lookup(self, phoneNumber: str) -> List[str]:
        return list(self._by_number.get(phoneNumber, ()))

    # ---- level 3 ----------------------------------------------------------
    def addWord(self, word: str) -> bool:
        bucket = self._by_number.setdefault(_digits(word), {})
        if word in bucket:
            return False
        bucket[word] = None
        return True

    def removeWord(self, word: str) -> bool:
        number = _digits(word)
        bucket = self._by_number.get(number)
        if bucket is None or word not in bucket:
            return False
        del bucket[word]
        if not bucket:
            del self._by_number[number]
        return True
