class CSATTracker:

    def __init__(self, windowSize: int):
        pass

    # ---- level 1 ----------------------------------------------------------
    def record(self, conversationId: str, score: int, timestamp: int) -> None:
        pass

    def getAverage(self, currentTime: int) -> float:
        pass

    # ---- level 2 ----------------------------------------------------------
    def update(self, conversationId: str, score: int) -> None:
        pass

    # ---- level 3 ----------------------------------------------------------
    def getPercentile(self, currentTime: int, p: int) -> int:
        pass


# Your CSATTracker object will be instantiated and called as such:
# obj = CSATTracker(windowSize)
# obj.record(conversationId, score, timestamp)
# param_2 = obj.getAverage(currentTime)
# obj.update(conversationId, score)
# param_4 = obj.getPercentile(currentTime, p)
