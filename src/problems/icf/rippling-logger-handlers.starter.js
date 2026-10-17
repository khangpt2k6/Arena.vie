var Logger = function() {

};

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} kind
 * @param {string} arg
 * @return {void}
 */
Logger.prototype.addHandler = function(kind, arg) {

};

/**
 * @param {string} message
 * @return {string[]}
 */
Logger.prototype.log = function(message) {

};

/**
 * @return {string[]}
 */
Logger.prototype.getStored = function() {

};

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string[]} keywords
 * @return {number[]}
 */
Logger.prototype.search = function(keywords) {

};

// ---- level 3 ----------------------------------------------------------
/**
 * @param {string[]} kinds
 * @param {string[]} args
 * @return {void}
 */
Logger.prototype.addChain = function(kinds, args) {

};

/**
 * Your Logger object will be instantiated and called as such:
 * var obj = new Logger()
 * obj.addHandler(kind, arg)
 * var param_2 = obj.log(message)
 * var param_3 = obj.getStored()
 * var param_4 = obj.search(keywords)
 * obj.addChain(kinds, args)
 */
