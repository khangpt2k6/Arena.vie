var FileSystem = function() {

};

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} path
 * @return {string[]}
 */
FileSystem.prototype.ls = function(path) {

};

/**
 * @param {string} path
 * @return {void}
 */
FileSystem.prototype.mkdir = function(path) {

};

/**
 * @param {string} filePath
 * @param {string} content
 * @return {void}
 */
FileSystem.prototype.addContentToFile = function(filePath, content) {

};

/**
 * @param {string} filePath
 * @return {string}
 */
FileSystem.prototype.readContentFromFile = function(filePath) {

};

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string} path
 * @return {boolean}
 */
FileSystem.prototype.rm = function(path) {

};

/**
 * @param {string} path
 * @return {number}
 */
FileSystem.prototype.du = function(path) {

};

// ---- level 3 ----------------------------------------------------------
/**
 * @param {string} src
 * @param {string} dst
 * @return {boolean}
 */
FileSystem.prototype.mv = function(src, dst) {

};

/**
 * Your FileSystem object will be instantiated and called as such:
 * var obj = new FileSystem()
 * var param_1 = obj.ls(path)
 * obj.mkdir(path)
 * obj.addContentToFile(filePath, content)
 * var param_4 = obj.readContentFromFile(filePath)
 * var param_5 = obj.rm(path)
 * var param_6 = obj.du(path)
 * var param_7 = obj.mv(src, dst)
 */
