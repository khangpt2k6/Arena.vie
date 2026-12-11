// Contents live in blocks, and a path only points at a block. Two paths with
// the same data point at the same block, so the data is kept once. Each block
// counts the paths that point at it: when the count reaches zero nobody can
// read it any more and its bytes are freed. That count is what makes delete
// and overwrite safe. A design that points the second path at the first path
// loses the data as soon as the first path goes away.
//
// Blocks are indexed by length first. A real store hashes the bytes to find a
// duplicate, and hashing a large file is the expensive step, so it should only
// happen when some block of the same length already exists.

var FileSystem = function() {
  this.blockOf = new Map() // path -> { data, paths }
  this.bySize = new Map() // content length -> Map(content -> block)
  this.stored = 0 // total length of the blocks kept right now
}

// Take one path off its block, and free the block with its last path.
FileSystem.prototype.release = function(path) {
  const block = this.blockOf.get(path)
  this.blockOf.delete(path)
  block.paths -= 1
  if (block.paths > 0) return
  const sameSize = this.bySize.get(block.data.length)
  sameSize.delete(block.data)
  if (sameSize.size === 0) this.bySize.delete(block.data.length)
  this.stored -= block.data.length
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} path
 * @param {string} data
 * @return {void}
 */
FileSystem.prototype.writeFile = function(path, data) {
  if (this.blockOf.has(path)) this.release(path)
  // Only contents of the same length can be equal, so only they are compared.
  if (!this.bySize.has(data.length)) this.bySize.set(data.length, new Map())
  const sameSize = this.bySize.get(data.length)
  let block = sameSize.get(data)
  if (block === undefined) {
    block = { data, paths: 0 }
    sameSize.set(data, block)
    this.stored += data.length
  }
  block.paths += 1
  this.blockOf.set(path, block)
}

/**
 * @param {string} path
 * @return {string}
 */
FileSystem.prototype.readFile = function(path) {
  const block = this.blockOf.get(path)
  return block ? block.data : ''
}

/**
 * @return {number}
 */
FileSystem.prototype.storedBytes = function() {
  return this.stored
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string} path
 * @return {boolean}
 */
FileSystem.prototype.deleteFile = function(path) {
  if (!this.blockOf.has(path)) return false
  this.release(path)
  return true
}
