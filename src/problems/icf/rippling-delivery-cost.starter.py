class DeliveryCostTracker:

    def __init__(self):
        pass

    # ---- level 1 ----------------------------------------------------------
    def addDriver(self, driverId: int, hourlyRateCents: int) -> bool:
        pass

    def recordDelivery(self, driverId: int, startTime: int, endTime: int) -> bool:
        pass

    def getTotalCost(self) -> str:
        pass

    # ---- level 2 ----------------------------------------------------------
    def payUpTo(self, upToTime: int) -> str:
        pass

    def getTotalCostUnpaid(self) -> str:
        pass

    # ---- level 3 ----------------------------------------------------------
    def maxActiveDrivers(self, currentTime: int) -> int:
        pass

    # ---- level 4 ----------------------------------------------------------
    def updateDriverRate(self, driverId: int, hourlyRateCents: int, effectiveTime: int) -> bool:
        pass
