/**
 * @param {number[][]} tiers
 */
var RecipeCart = function(tiers) {

};

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} name
 * @param {string[]} ingredients
 * @return {boolean}
 */
RecipeCart.prototype.addRecipe = function(name, ingredients) {

};

/**
 * @param {string} name
 * @return {boolean}
 */
RecipeCart.prototype.removeRecipe = function(name) {

};

/**
 * @param {string} ingredient
 * @return {number}
 */
RecipeCart.prototype.count = function(ingredient) {

};

/**
 * @return {number}
 */
RecipeCart.prototype.totalDiscount = function() {

};

// ---- level 2 ----------------------------------------------------------
/**
 * @return {boolean}
 */
RecipeCart.prototype.undo = function() {

};

/**
 * @return {boolean}
 */
RecipeCart.prototype.redo = function() {

};

// ---- level 3 ----------------------------------------------------------
/**
 * @return {number}
 */
RecipeCart.prototype.version = function() {

};

/**
 * @param {number} version
 * @return {boolean}
 */
RecipeCart.prototype.checkout = function(version) {

};

/**
 * Your RecipeCart object will be instantiated and called as such:
 * var obj = new RecipeCart(tiers)
 * var param_1 = obj.addRecipe(name, ingredients)
 * var param_2 = obj.removeRecipe(name)
 * var param_3 = obj.count(ingredient)
 * var param_4 = obj.totalDiscount()
 * var param_5 = obj.undo()
 * var param_6 = obj.redo()
 * var param_7 = obj.version()
 * var param_8 = obj.checkout(version)
 */
