# Contents live in blocks, and a path only points at a block. Two paths with
# the same data point at the same block, so the data is kept once. Each block
# counts the paths that point at it: when the count reaches zero nobody can
# read it any more and its bytes are freed. That count is what makes delete
# and overwrite safe. A design that points the second path at the first path
# loses the data as soon as the first path goes away.
#
# Blocks are indexed by length first. A real store hashes the bytes to find a
# duplicate, and hashing a large file is the expensive step, so it should only
# happen when some block of the same length already exists.


class Block:
    """One stored content and the number of paths that share it."""

    def __init__(self, data: str):
        self.data = data
        self.paths = 0


class FileSystem:

    def __init__(self):
        self._block_of = {}   # path -> Block
        self._by_size = {}    # content length -> {content: Block}
        self._stored = 0      # total length of the blocks kept right now

    def _release(self, path: str) -> None:
        # Take one path off its block, and free the block with its last path.
        block = self._block_of.pop(path)
        block.paths -= 1
        if block.paths > 0:
            return
        same_size = self._by_size[len(block.data)]
        del same_size[block.data]
        if not same_size:
            del self._by_size[len(block.data)]
        self._stored -= len(block.data)

    # ---- level 1 ----------------------------------------------------------
    def writeFile(self, path: str, data: str) -> None:
        if path in self._block_of:
            self._release(path)
        # Only contents of the same length can be equal, so only they are compared.
        same_size = self._by_size.setdefault(len(data), {})
        block = same_size.get(data)
        if block is None:
            block = same_size[data] = Block(data)
            self._stored += len(data)
        block.paths += 1
        self._block_of[path] = block

    def readFile(self, path: str) -> str:
        block = self._block_of.get(path)
        return block.data if block else ""

    def storedBytes(self) -> int:
        return self._stored

    # ---- level 2 ----------------------------------------------------------
    def deleteFile(self, path: str) -> bool:
        if path not in self._block_of:
            return False
        self._release(path)
        return True
