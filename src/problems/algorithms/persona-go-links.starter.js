var GoLinks = function() {

};

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} alias
 * @param {string} url
 * @return {boolean}
 */
GoLinks.prototype.create = function(alias, url) {

};

/**
 * @param {string} alias
 * @return {string}
 */
GoLinks.prototype.visit = function(alias) {

};

/**
 * @param {string} alias
 * @return {boolean}
 */
GoLinks.prototype.remove = function(alias) {

};

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string} user
 * @return {string}
 */
GoLinks.prototype.signIn = function(user) {

};

/**
 * @param {string} session
 * @return {boolean}
 */
GoLinks.prototype.signOut = function(session) {

};

/**
 * @param {string} session
 * @param {string} alias
 * @param {string} url
 * @return {boolean}
 */
GoLinks.prototype.createAs = function(session, alias, url) {

};

/**
 * @param {string} session
 * @param {string} alias
 * @return {boolean}
 */
GoLinks.prototype.removeAs = function(session, alias) {

};

/**
 * @param {string} alias
 * @return {string}
 */
GoLinks.prototype.ownerOf = function(alias) {

};

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number} k
 * @return {string[]}
 */
GoLinks.prototype.topLinks = function(k) {

};

/**
 * @param {string} user
 * @return {string[]}
 */
GoLinks.prototype.linksBy = function(user) {

};

/**
 * Your GoLinks object will be instantiated and called as such:
 * var obj = new GoLinks()
 * var param_1 = obj.create(alias, url)
 * var param_2 = obj.visit(alias)
 * var param_3 = obj.remove(alias)
 * var param_4 = obj.signIn(user)
 * var param_5 = obj.signOut(session)
 * var param_6 = obj.createAs(session, alias, url)
 * var param_7 = obj.removeAs(session, alias)
 * var param_8 = obj.ownerOf(alias)
 * var param_9 = obj.topLinks(k)
 * var param_10 = obj.linksBy(user)
 */
