class FileSystem:

    def __init__(self):
        pass

    # ---- level 1 ----------------------------------------------------------
    def writeFile(self, path: str, data: str) -> None:
        pass

    def readFile(self, path: str) -> str:
        pass

    def storedBytes(self) -> int:
        pass

    # ---- level 2 ----------------------------------------------------------
    def deleteFile(self, path: str) -> bool:
        pass


# Your FileSystem object will be instantiated and called as such:
# obj = FileSystem()
# obj.writeFile(path, data)
# param_2 = obj.readFile(path)
# param_3 = obj.storedBytes()
# param_4 = obj.deleteFile(path)
