class Node:
    """The contract. A file and a folder answer all four of these."""

    name = ''

    def size(self) -> int:
        raise NotImplementedError

    def count(self) -> int:
        """How many files are at or below this node."""
        raise NotImplementedError

    def listing(self, prefix: str) -> list:
        """(path, size) for every file at or below this node."""
        raise NotImplementedError

    def render(self, depth: int) -> list:
        """One string per line, indented two spaces per level."""
        raise NotImplementedError


class FileNode(Node):
    def __init__(self, name: str, size: int) -> None:
        raise NotImplementedError


class Directory(Node):
    def __init__(self, name: str) -> None:
        raise NotImplementedError

    def add(self, node):
        """Returns the node that was added."""
        raise NotImplementedError

    def remove(self, name: str) -> bool:
        raise NotImplementedError

    def find(self, path: str):
        raise NotImplementedError

    def largest(self, n: int) -> list:
        """The n biggest files below here, as 'path(size)'."""
        raise NotImplementedError
