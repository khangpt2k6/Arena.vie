# A tree of items under one invisible root. Each item keeps its parent and an
# ordered list of children, and a map from id to item makes every lookup by id
# a dictionary hit instead of a search through the tree. Rendering walks the
# tree depth first with an explicit stack, so a deeply nested list cannot hit
# Python's recursion limit.


class _Item:
    __slots__ = ("id", "text", "done", "parent", "children")

    def __init__(self, item_id, text, parent):
        self.id = item_id
        self.text = text
        self.done = False
        self.parent = parent
        self.children = []


class TodoList:

    def __init__(self):
        self._root = _Item(0, "", None)
        self._items = {}
        self._next_id = 1

    def _insert(self, parent, text, position):
        item = _Item(self._next_id, text, parent)
        self._next_id += 1
        # list.insert already clamps a position past the end to an append.
        parent.children.insert(position, item)
        self._items[item.id] = item
        return item.id

    # ---- level 1 ----------------------------------------------------------
    def add(self, text: str, position: int) -> int:
        return self._insert(self._root, text, position)

    def markDone(self, id: int) -> None:
        self._items[id].done = True

    def markUndone(self, id: int) -> None:
        self._items[id].done = False

    def render(self) -> List[str]:
        lines = []
        # (item, depth), children pushed in reverse so the first pops first.
        stack = [(child, 0) for child in reversed(self._root.children)]
        while stack:
            item, depth = stack.pop()
            box = "[x] " if item.done else "[ ] "
            lines.append("  " * depth + box + item.text)
            for child in reversed(item.children):
                stack.append((child, depth + 1))
        return lines

    # ---- level 2 ----------------------------------------------------------
    def addChild(self, parentId: int, text: str, position: int) -> int:
        return self._insert(self._items[parentId], text, position)

    def removeItem(self, id: int) -> bool:
        item = self._items.get(id)
        if item is None:
            return False
        item.parent.children.remove(item)
        # Forget the whole subtree, or a later call could reach a removed id.
        stack = [item]
        while stack:
            node = stack.pop()
            del self._items[node.id]
            stack.extend(node.children)
        return True

    # ---- level 3 ----------------------------------------------------------
    def indent(self, id: int) -> bool:
        item = self._items[id]
        siblings = item.parent.children
        index = siblings.index(item)
        if index == 0:
            return False
        above = siblings[index - 1]
        del siblings[index]
        above.children.append(item)
        item.parent = above
        return True

    def outdent(self, id: int) -> bool:
        item = self._items[id]
        parent = item.parent
        if parent is self._root:
            return False
        grand = parent.parent
        parent.children.remove(item)
        grand.children.insert(grand.children.index(parent) + 1, item)
        item.parent = grand
        return True
