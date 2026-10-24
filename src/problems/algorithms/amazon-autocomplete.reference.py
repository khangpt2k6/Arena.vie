# A trie. Every node is a prefix; a word lives on the node where it ends.
# Level 1 walks to the prefix and lists its subtree in letter order, which is
# already sorted order. Level 2 keeps, on every node, the three smallest
# words below it, so a keystroke is one step and a copy. Level 3 ranks the
# subtree by how often each word was picked.


class TrieNode:
    __slots__ = ("children", "word", "best")

    def __init__(self):
        self.children = {}
        self.word = None  # the word that ends here, if any
        self.best = []  # the 3 smallest words in this subtree, sorted


class Autocomplete:

    def __init__(self):
        self.root = TrieNode()
        self.picks = {}  # word -> times selected; holds every inserted word

    def _node(self, prefix):
        node = self.root
        for ch in prefix:
            node = node.children.get(ch)
            if node is None:
                return None
        return node

    def _words(self, node):
        # Pre-order with children in letter order: a word comes before its
        # extensions and "ab..." before "ac...", which is sorted order.
        out = []
        stack = [node]
        while stack:
            current = stack.pop()
            if current.word is not None:
                out.append(current.word)
            for ch in sorted(current.children, reverse=True):
                stack.append(current.children[ch])
        return out

    # ---- level 1 ----------------------------------------------------------
    def insert(self, word: str) -> None:
        if word in self.picks:
            return
        self.picks[word] = 0
        node = self.root
        for ch in word:
            node = node.children.setdefault(ch, TrieNode())
            if len(node.best) < 3 or word < node.best[-1]:
                bisect.insort(node.best, word)
                del node.best[3:]
        node.word = word

    def find(self, prefix: str) -> List[str]:
        node = self._node(prefix)
        return self._words(node) if node else []

    # ---- level 2 ----------------------------------------------------------
    def typeAhead(self, query: str) -> List[List[str]]:
        result = []
        node = self.root
        for ch in query:
            node = node.children.get(ch) if node else None
            result.append(list(node.best) if node else [])
        return result

    # ---- level 3 ----------------------------------------------------------
    def select(self, word: str) -> None:
        self.insert(word)
        self.picks[word] += 1

    def top(self, prefix: str, k: int) -> List[str]:
        node = self._node(prefix)
        if node is None:
            return []
        return heapq.nsmallest(k, self._words(node), key=lambda w: (-self.picks[w], w))
