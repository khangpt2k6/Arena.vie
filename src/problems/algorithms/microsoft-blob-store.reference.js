// Each blob keeps two block lists, the way Azure block blobs do: blocks
// staged since the last commit, invisible to readers, and the blocks of the
// committed version. A commit builds the new version from either list and
// swaps it in whole, so a reader never sees half an upload.

// getEtag's answer for a blob with no committed version, and the ifMatch
// value that means "commit only if the blob does not exist yet".
const NO_ETAG = -1
// acquireLease's duration for a lease that never runs out.
const INFINITE = -1

class Blob {
  staged = new Map() // block id -> data, not visible yet
  committed = new Map() // block id -> data of the version
  content = ''
  etag = NO_ETAG
  leaseId = null
  leaseExpires = 0 // the clock value the lease ends at
}

class BlobStore {
  #blobs = new Map()
  #clock = 0

  #blob(name) {
    if (!this.#blobs.has(name)) this.#blobs.set(name, new Blob())
    return this.#blobs.get(name)
  }

  #activeLease(blob) {
    return blob.leaseId !== null && this.#clock < blob.leaseExpires ? blob.leaseId : null
  }

  #commit(name, blockIds) {
    const blob = this.#blob(name)
    const blocks = new Map()
    for (const blockId of blockIds) {
      // The staged block wins over a committed block with the same id.
      const data = blob.staged.has(blockId) ? blob.staged.get(blockId) : blob.committed.get(blockId)
      if (data === undefined) return false // nothing changes, staged blocks are kept
      blocks.set(blockId, data)
    }
    blob.content = blockIds.map((blockId) => blocks.get(blockId)).join('')
    blob.committed = blocks // committed blocks left out are dropped
    blob.staged = new Map() // and so is every staged block
    blob.etag = blob.etag === NO_ETAG ? 1 : blob.etag + 1
    return true
  }

  // ---- level 1 ----------------------------------------------------------
  stageBlock(blob, blockId, data) {
    this.#blob(blob).staged.set(blockId, data)
  }

  commitBlockList(blob, blockIds) {
    // A leased blob only takes commits that carry the lease (level 3).
    if (this.#activeLease(this.#blob(blob)) !== null) return false
    return this.#commit(blob, blockIds)
  }

  read(blob) {
    return this.#blob(blob).content
  }

  // ---- level 2 ----------------------------------------------------------
  getEtag(blob) {
    return this.#blob(blob).etag
  }

  commitIf(blob, blockIds, ifMatch) {
    // Compare and swap: the check and the write happen in one call.
    if (this.#blob(blob).etag !== ifMatch) return false
    return this.commitBlockList(blob, blockIds)
  }

  // ---- level 3 ----------------------------------------------------------
  advance(seconds) {
    this.#clock += seconds
  }

  acquireLease(blob, leaseId, duration) {
    const target = this.#blob(blob)
    if (target.etag === NO_ETAG) return false // only an existing blob can be leased
    const holder = this.#activeLease(target)
    if (holder !== null && holder !== leaseId) return false
    // A free blob, or the holder acquiring again, which renews the lease.
    target.leaseId = leaseId
    target.leaseExpires = duration === INFINITE ? Infinity : this.#clock + duration
    return true
  }

  releaseLease(blob, leaseId) {
    const target = this.#blob(blob)
    if (this.#activeLease(target) !== leaseId) return false
    target.leaseId = null
    return true
  }

  commitWithLease(blob, blockIds, leaseId) {
    // An expired lease id fails here, which fences off a writer that
    // stalled past its lease while someone else took the blob over.
    if (this.#activeLease(this.#blob(blob)) !== leaseId) return false
    return this.#commit(blob, blockIds)
  }
}
