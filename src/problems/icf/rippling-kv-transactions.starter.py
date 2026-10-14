class KeyValueStore:

    def __init__(self):
        pass

    # ---- level 1 ----------------------------------------------------------
    def set(self, key: str, value: str) -> None:
        pass

    def get(self, key: str) -> Optional[str]:
        pass

    def delete(self, key: str) -> bool:
        pass

    # ---- level 2 ----------------------------------------------------------
    def begin(self) -> None:
        pass

    def commit(self) -> bool:
        pass

    def rollback(self) -> bool:
        pass


# Your KeyValueStore object will be instantiated and called as such:
# obj = KeyValueStore()
# obj.set(key, value)
# param_2 = obj.get(key)
# param_3 = obj.delete(key)
# obj.begin()
# param_5 = obj.commit()
# param_6 = obj.rollback()
