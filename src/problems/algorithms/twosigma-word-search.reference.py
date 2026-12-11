# Level 1 walks the board from every cell and backs out of dead ends. Level 2
# puts every word into one trie and walks the board once, so words that share
# a prefix share the work.

STEPS = ((1, 0), (-1, 0), (0, 1), (0, -1))
END = '$'  # trie key that holds the finished word


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def exist(self, board: List[List[str]], word: str) -> bool:
        if not self.enoughLetters(board, word):
            return False
        return any(
            self.spells(board, row, col, word, 0)
            for row in range(len(board))
            for col in range(len(board[0]))
        )

    def enoughLetters(self, board: List[List[str]], word: str) -> bool:
        have = Counter(letter for line in board for letter in line)
        return all(have[letter] >= count for letter, count in Counter(word).items())

    def spells(self, board: List[List[str]], row: int, col: int, word: str, at: int) -> bool:
        if not self.inside(board, row, col) or board[row][col] != word[at]:
            return False
        if at == len(word) - 1:
            return True
        board[row][col] = '#'  # in use on this path
        found = any(self.spells(board, row + dr, col + dc, word, at + 1) for dr, dc in STEPS)
        board[row][col] = word[at]
        return found

    def inside(self, board: List[List[str]], row: int, col: int) -> bool:
        return 0 <= row < len(board) and 0 <= col < len(board[0])

    # ---- level 2 ----------------------------------------------------------
    def findWords(self, board: List[List[str]], words: List[str]) -> List[str]:
        trie = self.buildTrie(words)
        found = []
        for row in range(len(board)):
            for col in range(len(board[0])):
                self.collect(board, row, col, trie, found)
        return found

    def buildTrie(self, words: List[str]) -> dict:
        trie = {}
        for word in words:
            node = trie
            for letter in word:
                node = node.setdefault(letter, {})
            node[END] = word
        return trie

    def collect(self, board: List[List[str]], row: int, col: int, above: dict, found: List[str]) -> None:
        if not self.inside(board, row, col):
            return
        letter = board[row][col]
        node = above.get(letter)
        if node is None:
            return
        if END in node:
            found.append(node.pop(END))  # report a word once
        board[row][col] = '#'
        for dr, dc in STEPS:
            self.collect(board, row + dr, col + dc, node, found)
        board[row][col] = letter
        if not node:
            del above[letter]  # nothing left below: never walk here again
