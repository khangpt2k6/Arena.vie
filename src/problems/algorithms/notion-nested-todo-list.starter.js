var TodoList = function() {

};

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} text
 * @param {number} position
 * @return {number}
 */
TodoList.prototype.add = function(text, position) {

};

/**
 * @param {number} id
 * @return {void}
 */
TodoList.prototype.markDone = function(id) {

};

/**
 * @param {number} id
 * @return {void}
 */
TodoList.prototype.markUndone = function(id) {

};

/**
 * @return {string[]}
 */
TodoList.prototype.render = function() {

};

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number} parentId
 * @param {string} text
 * @param {number} position
 * @return {number}
 */
TodoList.prototype.addChild = function(parentId, text, position) {

};

/**
 * @param {number} id
 * @return {boolean}
 */
TodoList.prototype.removeItem = function(id) {

};

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number} id
 * @return {boolean}
 */
TodoList.prototype.indent = function(id) {

};

/**
 * @param {number} id
 * @return {boolean}
 */
TodoList.prototype.outdent = function(id) {

};

/**
 * Your TodoList object will be instantiated and called as such:
 * var obj = new TodoList()
 * var param_1 = obj.add(text, position)
 * obj.markDone(id)
 * obj.markUndone(id)
 * var param_4 = obj.render()
 * var param_5 = obj.addChild(parentId, text, position)
 * var param_6 = obj.removeItem(id)
 * var param_7 = obj.indent(id)
 * var param_8 = obj.outdent(id)
 */
