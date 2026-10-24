class BlockAllocator:

    def __init__(self, n: int):
        pass

    # ---- level 1 ----------------------------------------------------------
    def allocate(self, size: int, fileId: int) -> int:
        pass

    def free(self, fileId: int) -> int:
        pass

    # ---- level 2 ----------------------------------------------------------
    def freeBlocks(self) -> int:
        pass

    def largestFreeRun(self) -> int:
        pass

    # ---- level 3 ----------------------------------------------------------
    def allocateExtents(self, size: int, fileId: int) -> List[List[int]]:
        pass


# Your BlockAllocator object will be instantiated and called as such:
# obj = BlockAllocator(n)
# param_1 = obj.allocate(size, fileId)
# param_2 = obj.free(fileId)
# param_3 = obj.freeBlocks()
# param_4 = obj.largestFreeRun()
# param_5 = obj.allocateExtents(size, fileId)
