class PowerCellBank:

    def __init__(self, numRacks: int):
        pass

    # ---- level 1 ----------------------------------------------------------
    def loadCell(self, timestamp: float, cellId: str, ratedDuration: float) -> bool:
        pass

    def discharge(self, timestamp: float, maxDispatch: int) -> List[str]:
        pass

    # ---- level 2 ----------------------------------------------------------
    # No new methods. Each pull now also moves cells forward from the racks
    # behind.

    # ---- level 3 ----------------------------------------------------------
    # No new methods. discharge now balances neighbouring racks before it
    # pulls anything.


# Your PowerCellBank object will be instantiated and called as such:
# obj = PowerCellBank(numRacks)
# param_1 = obj.loadCell(timestamp, cellId, ratedDuration)
# param_2 = obj.discharge(timestamp, maxDispatch)
