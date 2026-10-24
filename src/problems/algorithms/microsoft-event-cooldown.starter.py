class EventCooldown:

    def __init__(self, defaultCooldown: int):
        pass

    # ---- level 1 ----------------------------------------------------------
    def setCooldown(self, type: str, cooldown: int) -> None:
        pass

    def tryFire(self, type: str, time: int) -> bool:
        pass

    # ---- level 2 ----------------------------------------------------------
    def setGlobalLimit(self, limit: int, window: int) -> None:
        pass

    # ---- level 3 ----------------------------------------------------------
    def nextAllowed(self, type: str, time: int) -> int:
        pass


# Your EventCooldown object will be instantiated and called as such:
# obj = EventCooldown(defaultCooldown)
# obj.setCooldown(type, cooldown)
# param_2 = obj.tryFire(type, time)
# obj.setGlobalLimit(limit, window)
# param_4 = obj.nextAllowed(type, time)
