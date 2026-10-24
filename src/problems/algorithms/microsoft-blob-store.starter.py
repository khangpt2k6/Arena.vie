from typing import List


class BlobStore:

    def __init__(self):
        pass

    # ---- level 1 ----------------------------------------------------------
    def stageBlock(self, blob: str, blockId: str, data: str) -> None:
        pass

    def commitBlockList(self, blob: str, blockIds: List[str]) -> bool:
        pass

    def read(self, blob: str) -> str:
        pass

    # ---- level 2 ----------------------------------------------------------
    def getEtag(self, blob: str) -> int:
        pass

    def commitIf(self, blob: str, blockIds: List[str], ifMatch: int) -> bool:
        pass

    # ---- level 3 ----------------------------------------------------------
    def advance(self, seconds: int) -> None:
        pass

    def acquireLease(self, blob: str, leaseId: str, duration: int) -> bool:
        pass

    def releaseLease(self, blob: str, leaseId: str) -> bool:
        pass

    def commitWithLease(self, blob: str, blockIds: List[str], leaseId: str) -> bool:
        pass


# Your BlobStore object will be instantiated and called as such:
# obj = BlobStore()
# obj.stageBlock(blob, blockId, data)
# param_2 = obj.commitBlockList(blob, blockIds)
# param_3 = obj.read(blob)
# param_4 = obj.getEtag(blob)
# param_5 = obj.commitIf(blob, blockIds, ifMatch)
# obj.advance(seconds)
# param_7 = obj.acquireLease(blob, leaseId, duration)
# param_8 = obj.releaseLease(blob, leaseId)
# param_9 = obj.commitWithLease(blob, blockIds, leaseId)
