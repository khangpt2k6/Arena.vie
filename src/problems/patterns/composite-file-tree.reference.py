class Node:
    """The contract. Nothing above a node cares whether it holds children."""

    name = ''

    def size(self) -> int:
        raise NotImplementedError

    def count(self) -> int:
        raise NotImplementedError

    def listing(self, prefix: str) -> list:
        raise NotImplementedError

    def render(self, depth: int) -> list:
        raise NotImplementedError


class FileNode(Node):
    """The leaf. It answers for itself and stops the recursion."""

    def __init__(self, name: str, size: int) -> None:
        self.name = name
        self._size = int(size)

    def size(self) -> int:
        return self._size

    def count(self) -> int:
        return 1

    def listing(self, prefix: str) -> list:
        return [(prefix + self.name, self._size)]

    def render(self, depth: int) -> list:
        return ['  ' * depth + '%s (%d)' % (self.name, self._size)]


class Directory(Node):
    """The composite. Every question it is asked, it forwards to its children."""

    def __init__(self, name: str) -> None:
        self.name = name
        self._children = {}

    def _ordered(self) -> list:
        return [self._children[key] for key in sorted(self._children)]

    def add(self, node):
        if node.name in self._children:
            raise ValueError('duplicate name: ' + node.name)
        self._children[node.name] = node
        return node

    def remove(self, name: str) -> bool:
        return self._children.pop(name, None) is not None

    def find(self, path: str):
        parts = [part for part in path.split('/') if part]
        if not parts:
            return self
        child = self._children.get(parts[0])
        if child is None:
            return None
        if len(parts) == 1:
            return child
        # Hand the rest of the path down. A leaf simply has no find to hand it to.
        deeper = getattr(child, 'find', None)
        return None if deeper is None else deeper('/'.join(parts[1:]))

    def size(self) -> int:
        return sum(child.size() for child in self._children.values())

    def count(self) -> int:
        return sum(child.count() for child in self._children.values())

    def listing(self, prefix: str) -> list:
        here = prefix + self.name + '/'
        entries = []
        for child in self._ordered():
            entries.extend(child.listing(here))
        return entries

    def render(self, depth: int) -> list:
        lines = ['  ' * depth + self.name + '/']
        for child in self._ordered():
            lines.extend(child.render(depth + 1))
        return lines

    def largest(self, n: int) -> list:
        entries = []
        for child in self._ordered():
            entries.extend(child.listing(''))
        entries.sort(key=lambda entry: (-entry[1], entry[0]))
        return ['%s(%d)' % (path, size) for path, size in entries[:n]]
