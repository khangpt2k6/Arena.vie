# Each blob keeps two block lists, the way Azure block blobs do: blocks
# staged since the last commit, invisible to readers, and the blocks of the
# committed version. A commit builds the new version from either list and
# swaps it in whole, so a reader never sees half an upload.
from typing import Dict, List, Optional

# getEtag's answer for a blob with no committed version, and the ifMatch
# value that means "commit only if the blob does not exist yet".
NO_ETAG = -1
# acquireLease's duration for a lease that never runs out.
INFINITE = -1


class Blob:
    def __init__(self):
        self.staged: Dict[str, str] = {}  # block id -> data, not visible yet
        self.committed: Dict[str, str] = {}  # block id -> data of the version
        self.content = ""
        self.etag = NO_ETAG
        self.lease_id: Optional[str] = None
        self.lease_expires = 0.0  # the clock value the lease ends at


class BlobStore:

    def __init__(self):
        self._blobs: Dict[str, Blob] = {}
        self._clock = 0

    def _blob(self, name: str) -> Blob:
        if name not in self._blobs:
            self._blobs[name] = Blob()
        return self._blobs[name]

    def _active_lease(self, blob: Blob) -> Optional[str]:
        if blob.lease_id is not None and self._clock < blob.lease_expires:
            return blob.lease_id
        return None

    def _commit(self, name: str, block_ids: List[str]) -> bool:
        blob = self._blob(name)
        blocks = {}
        for block_id in block_ids:
            # The staged block wins over a committed block with the same id.
            data = blob.staged.get(block_id, blob.committed.get(block_id))
            if data is None:
                return False  # nothing changes, staged blocks are kept
            blocks[block_id] = data
        blob.content = "".join(blocks[block_id] for block_id in block_ids)
        blob.committed = blocks  # committed blocks left out are dropped
        blob.staged = {}  # and so is every staged block
        blob.etag = 1 if blob.etag == NO_ETAG else blob.etag + 1
        return True

    # ---- level 1 ----------------------------------------------------------
    def stageBlock(self, blob: str, blockId: str, data: str) -> None:
        self._blob(blob).staged[blockId] = data

    def commitBlockList(self, blob: str, blockIds: List[str]) -> bool:
        # A leased blob only takes commits that carry the lease (level 3).
        if self._active_lease(self._blob(blob)) is not None:
            return False
        return self._commit(blob, blockIds)

    def read(self, blob: str) -> str:
        return self._blob(blob).content

    # ---- level 2 ----------------------------------------------------------
    def getEtag(self, blob: str) -> int:
        return self._blob(blob).etag

    def commitIf(self, blob: str, blockIds: List[str], ifMatch: int) -> bool:
        # Compare and swap: the check and the write happen in one call.
        if self._blob(blob).etag != ifMatch:
            return False
        return self.commitBlockList(blob, blockIds)

    # ---- level 3 ----------------------------------------------------------
    def advance(self, seconds: int) -> None:
        self._clock += seconds

    def acquireLease(self, blob: str, leaseId: str, duration: int) -> bool:
        target = self._blob(blob)
        if target.etag == NO_ETAG:
            return False  # only an existing blob can be leased
        holder = self._active_lease(target)
        if holder is not None and holder != leaseId:
            return False
        # A free blob, or the holder acquiring again, which renews the lease.
        target.lease_id = leaseId
        target.lease_expires = float("inf") if duration == INFINITE else self._clock + duration
        return True

    def releaseLease(self, blob: str, leaseId: str) -> bool:
        target = self._blob(blob)
        if self._active_lease(target) != leaseId:
            return False
        target.lease_id = None
        return True

    def commitWithLease(self, blob: str, blockIds: List[str], leaseId: str) -> bool:
        # An expired lease id fails here, which fences off a writer that
        # stalled past its lease while someone else took the blob over.
        if self._active_lease(self._blob(blob)) != leaseId:
            return False
        return self._commit(blob, blockIds)
