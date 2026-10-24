/**
 * @param {number} n
 */
var BlockAllocator = function(n) {

};

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number} size
 * @param {number} fileId
 * @return {number}
 */
BlockAllocator.prototype.allocate = function(size, fileId) {

};

/**
 * @param {number} fileId
 * @return {number}
 */
BlockAllocator.prototype.free = function(fileId) {

};

// ---- level 2 ----------------------------------------------------------
/**
 * @return {number}
 */
BlockAllocator.prototype.freeBlocks = function() {

};

/**
 * @return {number}
 */
BlockAllocator.prototype.largestFreeRun = function() {

};

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number} size
 * @param {number} fileId
 * @return {number[][]}
 */
BlockAllocator.prototype.allocateExtents = function(size, fileId) {

};

/**
 * Your BlockAllocator object will be instantiated and called as such:
 * var obj = new BlockAllocator(n)
 * var param_1 = obj.allocate(size, fileId)
 * var param_2 = obj.free(fileId)
 * var param_3 = obj.freeBlocks()
 * var param_4 = obj.largestFreeRun()
 * var param_5 = obj.allocateExtents(size, fileId)
 */
