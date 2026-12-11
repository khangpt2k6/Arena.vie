/**
 * @param {number} numRacks
 */
var PowerCellBank = function(numRacks) {

};

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number} timestamp
 * @param {string} cellId
 * @param {number} ratedDuration
 * @return {boolean}
 */
PowerCellBank.prototype.loadCell = function(timestamp, cellId, ratedDuration) {

};

/**
 * @param {number} timestamp
 * @param {number} maxDispatch
 * @return {string[]}
 */
PowerCellBank.prototype.discharge = function(timestamp, maxDispatch) {

};

// ---- level 2 ----------------------------------------------------------
// No new methods. Each pull now also moves cells forward from the racks
// behind.

// ---- level 3 ----------------------------------------------------------
// No new methods. discharge now balances neighbouring racks before it pulls
// anything.

/**
 * Your PowerCellBank object will be instantiated and called as such:
 * var obj = new PowerCellBank(numRacks)
 * var param_1 = obj.loadCell(timestamp, cellId, ratedDuration)
 * var param_2 = obj.discharge(timestamp, maxDispatch)
 */
