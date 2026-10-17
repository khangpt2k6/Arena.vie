class Logger:

    def __init__(self):
        pass

    # ---- level 1 ----------------------------------------------------------
    def addHandler(self, kind: str, arg: str) -> None:
        pass

    def log(self, message: str) -> List[str]:
        pass

    def getStored(self) -> List[str]:
        pass

    # ---- level 2 ----------------------------------------------------------
    def search(self, keywords: List[str]) -> List[int]:
        pass

    # ---- level 3 ----------------------------------------------------------
    def addChain(self, kinds: List[str], args: List[str]) -> None:
        pass


# Your Logger object will be instantiated and called as such:
# obj = Logger()
# obj.addHandler(kind, arg)
# param_2 = obj.log(message)
# param_3 = obj.getStored()
# param_4 = obj.search(keywords)
# obj.addChain(kinds, args)
