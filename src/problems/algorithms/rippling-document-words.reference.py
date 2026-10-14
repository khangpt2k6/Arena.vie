# Words in a document: how many, the most common one, then the k most common.
# Every level splits the document the same way, so the split lives in one
# helper and each method only decides what to do with the words.
from collections import Counter
from typing import List

WHITESPACE = " \t\n\r"


def _words(document: str, delimiters: str) -> List[str]:
    """Every word in order: the runs left between separators."""
    # Turn every separator into a space, then split on runs of spaces, which
    # drops the empty pieces that consecutive or trailing separators leave.
    table = str.maketrans({ch: " " for ch in WHITESPACE + delimiters})
    return document.translate(table).split()


def _lower_counts(document: str, delimiters: str) -> Counter:
    # Split first, then lowercase, so a delimiter only matches its own case.
    return Counter(word.lower() for word in _words(document, delimiters))


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def countWords(self, document: str, delimiters: str) -> int:
        return len(_words(document, delimiters))

    # ---- level 2 ----------------------------------------------------------
    def mostFrequentWord(self, document: str, delimiters: str) -> str:
        counts = _lower_counts(document, delimiters)
        # Highest count first, then the alphabet: the smallest (-count, word).
        return min(counts, key=lambda word: (-counts[word], word), default="")

    # ---- level 3 ----------------------------------------------------------
    def topKFrequentWords(self, document: str, delimiters: str, k: int) -> List[str]:
        counts = _lower_counts(document, delimiters)
        ranked = sorted(counts, key=lambda word: (-counts[word], word))
        return ranked[:k]
