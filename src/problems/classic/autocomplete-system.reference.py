import heapq


class TrieNode:
    """One character of a prefix, and the phrases that start with that prefix."""

    def __init__(self):
        self.children = {}
        self.phrases = set()


class Autocomplete:
    """Counts in a dict, plus a trie from each prefix to the phrases under it.

    add and remove walk one node per character of the phrase, O(L). suggest
    walks the p characters of the prefix, then ranks only the m phrases that
    match, O(p + m). Without the trie, suggest would test all n phrases.
    """

    LIMIT = 3

    def __init__(self):
        self._counts = {}
        self._root = TrieNode()

    def add(self, phrase, count=1):
        if phrase not in self._counts:
            self._counts[phrase] = 0
            self._index(phrase)
        self._counts[phrase] += count
        return self._counts[phrase]

    def suggest(self, prefix):
        node = self._find(prefix)
        if node is None:
            return []
        return heapq.nsmallest(self.LIMIT, node.phrases, key=self._rank_key)

    def remove(self, phrase):
        if phrase not in self._counts:
            return False
        del self._counts[phrase]
        self._unindex(phrase)
        return True

    def _rank_key(self, phrase):
        # Highest count first, then plain string order.
        return (-self._counts[phrase], phrase)

    def _find(self, prefix):
        node = self._root
        for char in prefix:
            node = node.children.get(char)
            if node is None:
                return None
        return node

    def _index(self, phrase):
        node = self._root
        node.phrases.add(phrase)
        for char in phrase:
            if char not in node.children:
                node.children[char] = TrieNode()
            node = node.children[char]
            node.phrases.add(phrase)

    def _unindex(self, phrase):
        node = self._root
        node.phrases.discard(phrase)
        for char in phrase:
            child = node.children[char]
            child.phrases.discard(phrase)
            if not child.phrases:
                # No phrase passes through here any more, so nothing below does either.
                del node.children[char]
                return
            node = child
