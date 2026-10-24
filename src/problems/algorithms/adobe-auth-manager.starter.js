/**
 * @param {number} timeToLive
 */
var AuthenticationManager = function(timeToLive) {

};

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} tokenId
 * @param {number} currentTime
 * @return {void}
 */
AuthenticationManager.prototype.generate = function(tokenId, currentTime) {

};

/**
 * @param {string} tokenId
 * @param {number} currentTime
 * @return {void}
 */
AuthenticationManager.prototype.renew = function(tokenId, currentTime) {

};

/**
 * @param {number} currentTime
 * @return {number}
 */
AuthenticationManager.prototype.countUnexpiredTokens = function(currentTime) {

};

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string} tokenId
 * @param {number} currentTime
 * @param {number} ttl
 * @return {void}
 */
AuthenticationManager.prototype.generateWithTtl = function(tokenId, currentTime, ttl) {

};

/**
 * Your AuthenticationManager object will be instantiated and called as such:
 * var obj = new AuthenticationManager(timeToLive)
 * obj.generate(tokenId, currentTime)
 * obj.renew(tokenId, currentTime)
 * var param_3 = obj.countUnexpiredTokens(currentTime)
 * obj.generateWithTtl(tokenId, currentTime, ttl)
 */
