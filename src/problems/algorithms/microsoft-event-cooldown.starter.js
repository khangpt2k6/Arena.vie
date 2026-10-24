/**
 * @param {number} defaultCooldown
 */
var EventCooldown = function(defaultCooldown) {

};

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} type
 * @param {number} cooldown
 * @return {void}
 */
EventCooldown.prototype.setCooldown = function(type, cooldown) {

};

/**
 * @param {string} type
 * @param {number} time
 * @return {boolean}
 */
EventCooldown.prototype.tryFire = function(type, time) {

};

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number} limit
 * @param {number} window
 * @return {void}
 */
EventCooldown.prototype.setGlobalLimit = function(limit, window) {

};

// ---- level 3 ----------------------------------------------------------
/**
 * @param {string} type
 * @param {number} time
 * @return {number}
 */
EventCooldown.prototype.nextAllowed = function(type, time) {

};

/**
 * Your EventCooldown object will be instantiated and called as such:
 * var obj = new EventCooldown(defaultCooldown)
 * obj.setCooldown(type, cooldown)
 * var param_2 = obj.tryFire(type, time)
 * obj.setGlobalLimit(limit, window)
 * var param_4 = obj.nextAllowed(type, time)
 */
