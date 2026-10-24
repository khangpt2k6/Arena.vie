/**
 * @param {number} fileSize
 * @param {number} chunkSize
 */
var FileDownloader = function(fileSize, chunkSize) {

};

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number} start
 * @param {number} end
 * @return {number}
 */
FileDownloader.prototype.receive = function(start, end) {

};

/**
 * @return {boolean}
 */
FileDownloader.prototype.isComplete = function() {

};

// ---- level 2 ----------------------------------------------------------
/**
 * @return {number[]}
 */
FileDownloader.prototype.missingChunks = function() {

};

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number} k
 * @return {number[][]}
 */
FileDownloader.prototype.nextRequests = function(k) {

};

/**
 * Your FileDownloader object will be instantiated and called as such:
 * var obj = new FileDownloader(fileSize, chunkSize)
 * var param_1 = obj.receive(start, end)
 * var param_2 = obj.isComplete()
 * var param_3 = obj.missingChunks()
 * var param_4 = obj.nextRequests(k)
 */
