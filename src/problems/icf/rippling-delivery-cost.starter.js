var DeliveryCostTracker = function() {

};

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number} driverId
 * @param {number} hourlyRateCents
 * @return {boolean}
 */
DeliveryCostTracker.prototype.addDriver = function(driverId, hourlyRateCents) {

};

/**
 * @param {number} driverId
 * @param {number} startTime
 * @param {number} endTime
 * @return {boolean}
 */
DeliveryCostTracker.prototype.recordDelivery = function(driverId, startTime, endTime) {

};

/**
 * @return {string}
 */
DeliveryCostTracker.prototype.getTotalCost = function() {

};

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number} upToTime
 * @return {string}
 */
DeliveryCostTracker.prototype.payUpTo = function(upToTime) {

};

/**
 * @return {string}
 */
DeliveryCostTracker.prototype.getTotalCostUnpaid = function() {

};

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number} currentTime
 * @return {number}
 */
DeliveryCostTracker.prototype.maxActiveDrivers = function(currentTime) {

};

// ---- level 4 ----------------------------------------------------------
/**
 * @param {number} driverId
 * @param {number} hourlyRateCents
 * @param {number} effectiveTime
 * @return {boolean}
 */
DeliveryCostTracker.prototype.updateDriverRate = function(driverId, hourlyRateCents, effectiveTime) {

};
