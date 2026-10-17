var AccessManager = function() {

};

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} employeeId
 * @param {string} resourceId
 * @param {string} accessType
 * @return {boolean}
 */
AccessManager.prototype.grantAccess = function(employeeId, resourceId, accessType) {

};

/**
 * @param {string} employeeId
 * @param {string} resourceId
 * @return {string[]}
 */
AccessManager.prototype.retrieveAccess = function(employeeId, resourceId) {

};

/**
 * @param {string} employeeId
 * @return {string[]}
 */
AccessManager.prototype.retrieveResources = function(employeeId) {

};

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string} employeeId
 * @param {string} resourceId
 * @param {string | null} accessType
 * @return {boolean}
 */
AccessManager.prototype.revokeAccess = function(employeeId, resourceId, accessType) {

};

/**
 * Your AccessManager object will be instantiated and called as such:
 * var obj = new AccessManager()
 * var param_1 = obj.grantAccess(employeeId, resourceId, accessType)
 * var param_2 = obj.retrieveAccess(employeeId, resourceId)
 * var param_3 = obj.retrieveResources(employeeId)
 * var param_4 = obj.revokeAccess(employeeId, resourceId, accessType)
 */
