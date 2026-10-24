class FileDownloader:

    def __init__(self, fileSize: int, chunkSize: int):
        pass

    # ---- level 1 ----------------------------------------------------------
    def receive(self, start: int, end: int) -> int:
        pass

    def isComplete(self) -> bool:
        pass

    # ---- level 2 ----------------------------------------------------------
    def missingChunks(self) -> List[int]:
        pass

    # ---- level 3 ----------------------------------------------------------
    def nextRequests(self, k: int) -> List[List[int]]:
        pass


# Your FileDownloader object will be instantiated and called as such:
# obj = FileDownloader(fileSize, chunkSize)
# param_1 = obj.receive(start, end)
# param_2 = obj.isComplete()
# param_3 = obj.missingChunks()
# param_4 = obj.nextRequests(k)
