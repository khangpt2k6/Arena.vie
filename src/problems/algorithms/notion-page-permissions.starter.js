var PagePermissions = function() {

};

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number} pageId
 * @param {number} parentId
 * @return {void}
 */
PagePermissions.prototype.addPage = function(pageId, parentId) {

};

/**
 * @param {number} pageId
 * @param {string} user
 * @param {string} level
 * @return {void}
 */
PagePermissions.prototype.grant = function(pageId, user, level) {

};

/**
 * @param {number} pageId
 * @param {string} user
 * @return {string}
 */
PagePermissions.prototype.access = function(pageId, user) {

};

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string} user
 * @param {string} group
 * @return {void}
 */
PagePermissions.prototype.addToGroup = function(user, group) {

};

/**
 * @param {string} user
 * @param {string} group
 * @return {void}
 */
PagePermissions.prototype.removeFromGroup = function(user, group) {

};

/**
 * @param {number} pageId
 * @param {string} group
 * @param {string} level
 * @return {void}
 */
PagePermissions.prototype.grantGroup = function(pageId, group, level) {

};

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number} pageId
 * @return {void}
 */
PagePermissions.prototype.stopInheriting = function(pageId) {

};

/**
 * @param {number} pageId
 * @param {number} newParentId
 * @return {boolean}
 */
PagePermissions.prototype.movePage = function(pageId, newParentId) {

};

/**
 * Your PagePermissions object will be instantiated and called as such:
 * var obj = new PagePermissions()
 * obj.addPage(pageId, parentId)
 * obj.grant(pageId, user, level)
 * var param_3 = obj.access(pageId, user)
 * obj.addToGroup(user, group)
 * obj.removeFromGroup(user, group)
 * obj.grantGroup(pageId, group, level)
 * obj.stopInheriting(pageId)
 * var param_8 = obj.movePage(pageId, newParentId)
 */
