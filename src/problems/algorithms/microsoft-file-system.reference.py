# A tree of nodes, one per directory or file. A directory maps child names to
# nodes and a file holds its content, so every call walks the path once, one
# name at a time, and never scans the rest of the tree.
from typing import Dict, List, Optional


class Node:
    def __init__(self, is_file: bool = False):
        self.is_file = is_file
        self.children: Dict[str, "Node"] = {}  # empty for a file
        self.content: List[str] = []  # pieces, joined on read


def split(path: str) -> List[str]:
    # "/" is the root, "/a/b" is ["a", "b"].
    return [name for name in path.split("/") if name]


class FileSystem:

    def __init__(self):
        self._root = Node()

    def _find(self, path: str) -> Optional[Node]:
        node = self._root
        for name in split(path):
            if node.is_file or name not in node.children:
                return None
            node = node.children[name]
        return node

    def _walk(self, names: List[str]) -> Node:
        """The node at names, creating every missing directory on the way."""
        node = self._root
        for name in names:
            if name not in node.children:
                node.children[name] = Node()
            node = node.children[name]
        return node

    # ---- level 1 ----------------------------------------------------------
    def ls(self, path: str) -> List[str]:
        node = self._find(path)
        if node.is_file:
            return [split(path)[-1]]
        return sorted(node.children)

    def mkdir(self, path: str) -> None:
        self._walk(split(path))

    def addContentToFile(self, filePath: str, content: str) -> None:
        names = split(filePath)
        parent = self._walk(names[:-1])
        name = names[-1]
        if name not in parent.children:
            parent.children[name] = Node(is_file=True)
        # Appending pieces keeps a long run of small appends linear.
        parent.children[name].content.append(content)

    def readContentFromFile(self, filePath: str) -> str:
        node = self._find(filePath)
        joined = "".join(node.content)
        node.content = [joined]
        return joined

    # ---- level 2 ----------------------------------------------------------
    def rm(self, path: str) -> bool:
        names = split(path)
        parent = self._find("/" + "/".join(names[:-1]))
        if parent is None or parent.is_file or names[-1] not in parent.children:
            return False
        # Unlinking the node drops its whole subtree with it.
        del parent.children[names[-1]]
        return True

    def du(self, path: str) -> int:
        node = self._find(path)
        if node is None:
            return -1
        total = 0
        stack = [node]
        while stack:
            current = stack.pop()
            if current.is_file:
                total += sum(len(piece) for piece in current.content)
            stack.extend(current.children.values())
        return total

    # ---- level 3 ----------------------------------------------------------
    def mv(self, src: str, dst: str) -> bool:
        source, target = split(src), split(dst)
        # A directory cannot move inside itself, and "/" never moves.
        if not source or target[: len(source)] == source:
            return False
        src_parent = self._find("/" + "/".join(source[:-1]))
        if src_parent is None or src_parent.is_file or source[-1] not in src_parent.children:
            return False
        dst_parent = self._find("/" + "/".join(target[:-1]))
        if dst_parent is None or dst_parent.is_file or target[-1] in dst_parent.children:
            return False
        # One pointer moves, however big the subtree under it is.
        dst_parent.children[target[-1]] = src_parent.children.pop(source[-1])
        return True
