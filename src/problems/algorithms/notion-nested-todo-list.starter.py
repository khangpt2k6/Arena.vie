class TodoList:

    def __init__(self):
        pass

    # ---- level 1 ----------------------------------------------------------
    def add(self, text: str, position: int) -> int:
        pass

    def markDone(self, id: int) -> None:
        pass

    def markUndone(self, id: int) -> None:
        pass

    def render(self) -> List[str]:
        pass

    # ---- level 2 ----------------------------------------------------------
    def addChild(self, parentId: int, text: str, position: int) -> int:
        pass

    def removeItem(self, id: int) -> bool:
        pass

    # ---- level 3 ----------------------------------------------------------
    def indent(self, id: int) -> bool:
        pass

    def outdent(self, id: int) -> bool:
        pass


# Your TodoList object will be instantiated and called as such:
# obj = TodoList()
# param_1 = obj.add(text, position)
# obj.markDone(id)
# obj.markUndone(id)
# param_4 = obj.render()
# param_5 = obj.addChild(parentId, text, position)
# param_6 = obj.removeItem(id)
# param_7 = obj.indent(id)
# param_8 = obj.outdent(id)
