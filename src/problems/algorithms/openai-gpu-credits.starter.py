class GPUCredits:

    def __init__(self):
        pass

    # ---- level 1 ----------------------------------------------------------
    def addCredit(self, creditId: str, amount: int, timestamp: int, expiration: int) -> None:
        pass

    def charge(self, amount: int, timestamp: int) -> None:
        pass

    def getBalance(self, timestamp: int) -> int:
        pass

    # ---- level 2 ----------------------------------------------------------
    # Calls now arrive in any timestamp order. The three methods keep their
    # signatures.


# Your GPUCredits object will be instantiated and called as such:
# obj = GPUCredits()
# obj.addCredit(creditId, amount, timestamp, expiration)
# obj.charge(amount, timestamp)
# param_3 = obj.getBalance(timestamp)
