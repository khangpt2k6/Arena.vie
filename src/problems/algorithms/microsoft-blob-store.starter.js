var BlobStore = function() {

};

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} blob
 * @param {string} blockId
 * @param {string} data
 * @return {void}
 */
BlobStore.prototype.stageBlock = function(blob, blockId, data) {

};

/**
 * @param {string} blob
 * @param {string[]} blockIds
 * @return {boolean}
 */
BlobStore.prototype.commitBlockList = function(blob, blockIds) {

};

/**
 * @param {string} blob
 * @return {string}
 */
BlobStore.prototype.read = function(blob) {

};

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string} blob
 * @return {number}
 */
BlobStore.prototype.getEtag = function(blob) {

};

/**
 * @param {string} blob
 * @param {string[]} blockIds
 * @param {number} ifMatch
 * @return {boolean}
 */
BlobStore.prototype.commitIf = function(blob, blockIds, ifMatch) {

};

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number} seconds
 * @return {void}
 */
BlobStore.prototype.advance = function(seconds) {

};

/**
 * @param {string} blob
 * @param {string} leaseId
 * @param {number} duration
 * @return {boolean}
 */
BlobStore.prototype.acquireLease = function(blob, leaseId, duration) {

};

/**
 * @param {string} blob
 * @param {string} leaseId
 * @return {boolean}
 */
BlobStore.prototype.releaseLease = function(blob, leaseId) {

};

/**
 * @param {string} blob
 * @param {string[]} blockIds
 * @param {string} leaseId
 * @return {boolean}
 */
BlobStore.prototype.commitWithLease = function(blob, blockIds, leaseId) {

};

/**
 * Your BlobStore object will be instantiated and called as such:
 * var obj = new BlobStore()
 * obj.stageBlock(blob, blockId, data)
 * var param_2 = obj.commitBlockList(blob, blockIds)
 * var param_3 = obj.read(blob)
 * var param_4 = obj.getEtag(blob)
 * var param_5 = obj.commitIf(blob, blockIds, ifMatch)
 * obj.advance(seconds)
 * var param_7 = obj.acquireLease(blob, leaseId, duration)
 * var param_8 = obj.releaseLease(blob, leaseId)
 * var param_9 = obj.commitWithLease(blob, blockIds, leaseId)
 */
