# Reverse the order of words three ways: on a string with split and join,
# on a character array in place, and on a character array that first needs
# its extra spaces squeezed out. The in-place trick: reverse everything, then
# reverse each word back.


def _flip(chars, lo, hi):
    while lo < hi:
        chars[lo], chars[hi] = chars[hi], chars[lo]
        lo += 1
        hi -= 1


def _flip_words(chars, length):
    # Reverse the first `length` characters, then each word inside them.
    _flip(chars, 0, length - 1)
    start = 0
    for i in range(length + 1):
        if i == length or chars[i] == ' ':
            _flip(chars, start, i - 1)
            start = i + 1


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def reverseWords(self, s: str) -> str:
        # split() with no argument drops leading, trailing and repeated spaces.
        return ' '.join(reversed(s.split()))

    # ---- level 2 ----------------------------------------------------------
    def reverseWordsInPlace(self, chars: List[str]) -> None:
        _flip_words(chars, len(chars))

    # ---- level 3 ----------------------------------------------------------
    def cleanAndReverse(self, chars: List[str]) -> int:
        # Copy each word to the front with one space before it. The write
        # index never passes the read index, so nothing unread is lost.
        n = len(chars)
        write = 0
        i = 0
        while i < n:
            if chars[i] == ' ':
                i += 1
                continue
            if write > 0:
                chars[write] = ' '
                write += 1
            while i < n and chars[i] != ' ':
                chars[write] = chars[i]
                write += 1
                i += 1
        _flip_words(chars, write)
        return write
