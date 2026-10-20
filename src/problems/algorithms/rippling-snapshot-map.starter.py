class SnapshotMap:

    def __init__(self):
        pass

    # ---- level 1 ----------------------------------------------------------
    def put(self, key: str, value: int) -> None:
        pass

    def get(self, key: str) -> int:
        pass

    def snap(self) -> int:
        pass

    def getAt(self, key: str, snapId: int) -> int:
        pass

    # ---- level 2 ----------------------------------------------------------
    def remove(self, key: str) -> bool:
        pass


# Your SnapshotMap object will be instantiated and called as such:
# obj = SnapshotMap()
# obj.put(key, value)
# param_2 = obj.get(key)
# param_3 = obj.snap()
# param_4 = obj.getAt(key, snapId)
# param_5 = obj.remove(key)
