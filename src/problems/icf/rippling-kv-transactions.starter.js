var KeyValueStore = function() {

};

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} key
 * @param {string} value
 * @return {void}
 */
KeyValueStore.prototype.set = function(key, value) {

};

/**
 * @param {string} key
 * @return {string | null}
 */
KeyValueStore.prototype.get = function(key) {

};

/**
 * @param {string} key
 * @return {boolean}
 */
KeyValueStore.prototype.delete = function(key) {

};

// ---- level 2 ----------------------------------------------------------
/**
 * @return {void}
 */
KeyValueStore.prototype.begin = function() {

};

/**
 * @return {boolean}
 */
KeyValueStore.prototype.commit = function() {

};

/**
 * @return {boolean}
 */
KeyValueStore.prototype.rollback = function() {

};

/**
 * Your KeyValueStore object will be instantiated and called as such:
 * var obj = new KeyValueStore()
 * obj.set(key, value)
 * var param_2 = obj.get(key)
 * var param_3 = obj.delete(key)
 * obj.begin()
 * var param_5 = obj.commit()
 * var param_6 = obj.rollback()
 */
