var GPUCredits = function() {

};

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} creditId
 * @param {number} amount
 * @param {number} timestamp
 * @param {number} expiration
 * @return {void}
 */
GPUCredits.prototype.addCredit = function(creditId, amount, timestamp, expiration) {

};

/**
 * @param {number} amount
 * @param {number} timestamp
 * @return {void}
 */
GPUCredits.prototype.charge = function(amount, timestamp) {

};

/**
 * @param {number} timestamp
 * @return {number}
 */
GPUCredits.prototype.getBalance = function(timestamp) {

};

// ---- level 2 ----------------------------------------------------------
// Calls now arrive in any timestamp order. The three methods keep their
// signatures.

/**
 * Your GPUCredits object will be instantiated and called as such:
 * var obj = new GPUCredits()
 * obj.addCredit(creditId, amount, timestamp, expiration)
 * obj.charge(amount, timestamp)
 * var param_3 = obj.getBalance(timestamp)
 */
