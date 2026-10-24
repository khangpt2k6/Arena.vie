class Autocomplete:

    def __init__(self):
        pass

    # ---- level 1 ----------------------------------------------------------
    def insert(self, word: str) -> None:
        pass

    def find(self, prefix: str) -> List[str]:
        pass

    # ---- level 2 ----------------------------------------------------------
    def typeAhead(self, query: str) -> List[List[str]]:
        pass

    # ---- level 3 ----------------------------------------------------------
    def select(self, word: str) -> None:
        pass

    def top(self, prefix: str, k: int) -> List[str]:
        pass


# Your Autocomplete object will be instantiated and called as such:
# obj = Autocomplete()
# obj.insert(word)
# param_2 = obj.find(prefix)
# param_3 = obj.typeAhead(query)
# obj.select(word)
# param_5 = obj.top(prefix, k)
