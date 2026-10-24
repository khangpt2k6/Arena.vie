/**
 * @param {number} windowSize
 */
var CSATTracker = function(windowSize) {

};

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} conversationId
 * @param {number} score
 * @param {number} timestamp
 * @return {void}
 */
CSATTracker.prototype.record = function(conversationId, score, timestamp) {

};

/**
 * @param {number} currentTime
 * @return {number}
 */
CSATTracker.prototype.getAverage = function(currentTime) {

};

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string} conversationId
 * @param {number} score
 * @return {void}
 */
CSATTracker.prototype.update = function(conversationId, score) {

};

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number} currentTime
 * @param {number} p
 * @return {number}
 */
CSATTracker.prototype.getPercentile = function(currentTime, p) {

};

/**
 * Your CSATTracker object will be instantiated and called as such:
 * var obj = new CSATTracker(windowSize)
 * obj.record(conversationId, score, timestamp)
 * var param_2 = obj.getAverage(currentTime)
 * obj.update(conversationId, score)
 * var param_4 = obj.getPercentile(currentTime, p)
 */
