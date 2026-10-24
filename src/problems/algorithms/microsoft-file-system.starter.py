class FileSystem:

    def __init__(self):
        pass

    # ---- level 1 ----------------------------------------------------------
    def ls(self, path: str) -> List[str]:
        pass

    def mkdir(self, path: str) -> None:
        pass

    def addContentToFile(self, filePath: str, content: str) -> None:
        pass

    def readContentFromFile(self, filePath: str) -> str:
        pass

    # ---- level 2 ----------------------------------------------------------
    def rm(self, path: str) -> bool:
        pass

    def du(self, path: str) -> int:
        pass

    # ---- level 3 ----------------------------------------------------------
    def mv(self, src: str, dst: str) -> bool:
        pass


# Your FileSystem object will be instantiated and called as such:
# obj = FileSystem()
# param_1 = obj.ls(path)
# obj.mkdir(path)
# obj.addContentToFile(filePath, content)
# param_4 = obj.readContentFromFile(filePath)
# param_5 = obj.rm(path)
# param_6 = obj.du(path)
# param_7 = obj.mv(src, dst)
