// Keep a count per ingredient and the running discount total, and change the
// total by the difference in tier each time one count moves. Then the total is
// O(1) to read. History is a list of changes, [kind, name, ingredients], and a
// cursor: undo applies the inverse of the change before the cursor, redo
// reapplies the one after it. No snapshot of the cart is ever stored.

/**
 * @param {number[][]} tiers
 */
var RecipeCart = function(tiers) {
  this.mins = tiers.map((tier) => tier[0])
  this.amounts = tiers.map((tier) => tier[1])
  this.recipes = new Map()
  this.counts = new Map()
  this.total = 0
  this.history = []
  this.cursor = 0 // how many changes in history are applied
}

RecipeCart.prototype.discountFor = function(count) {
  // The last tier whose minimum is at most count, by binary search.
  let lo = 0
  let hi = this.mins.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (this.mins[mid] <= count) lo = mid + 1
    else hi = mid
  }
  return lo > 0 ? this.amounts[lo - 1] : 0
}

RecipeCart.prototype.bump = function(ingredient, delta) {
  const old = this.counts.get(ingredient) ?? 0
  const next = old + delta
  this.total += this.discountFor(next) - this.discountFor(old)
  if (next) this.counts.set(ingredient, next)
  else this.counts.delete(ingredient)
}

RecipeCart.prototype.put = function(name, ingredients) {
  this.recipes.set(name, ingredients)
  for (const ingredient of ingredients) this.bump(ingredient, 1)
}

RecipeCart.prototype.take = function(name) {
  const ingredients = this.recipes.get(name)
  this.recipes.delete(name)
  for (const ingredient of ingredients) this.bump(ingredient, -1)
  return ingredients
}

RecipeCart.prototype.record = function(kind, name, ingredients) {
  // A new change makes everything that could still be redone unreachable.
  this.history.length = this.cursor
  this.history.push([kind, name, ingredients])
  this.cursor += 1
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} name
 * @param {string[]} ingredients
 * @return {boolean}
 */
RecipeCart.prototype.addRecipe = function(name, ingredients) {
  if (this.recipes.has(name)) return false
  const copy = [...ingredients]
  this.put(name, copy)
  this.record('add', name, copy)
  return true
}

/**
 * @param {string} name
 * @return {boolean}
 */
RecipeCart.prototype.removeRecipe = function(name) {
  if (!this.recipes.has(name)) return false
  const ingredients = this.take(name)
  this.record('remove', name, ingredients)
  return true
}

/**
 * @param {string} ingredient
 * @return {number}
 */
RecipeCart.prototype.count = function(ingredient) {
  return this.counts.get(ingredient) ?? 0
}

/**
 * @return {number}
 */
RecipeCart.prototype.totalDiscount = function() {
  return this.total
}

// ---- level 2 ----------------------------------------------------------
/**
 * @return {boolean}
 */
RecipeCart.prototype.undo = function() {
  if (this.cursor === 0) return false
  const [kind, name, ingredients] = this.history[this.cursor - 1]
  if (kind === 'add') this.take(name)
  else this.put(name, ingredients)
  this.cursor -= 1
  return true
}

/**
 * @return {boolean}
 */
RecipeCart.prototype.redo = function() {
  if (this.cursor === this.history.length) return false
  const [kind, name, ingredients] = this.history[this.cursor]
  if (kind === 'add') this.put(name, ingredients)
  else this.take(name)
  this.cursor += 1
  return true
}

// ---- level 3 ----------------------------------------------------------
/**
 * @return {number}
 */
RecipeCart.prototype.version = function() {
  return this.cursor
}

/**
 * @param {number} version
 * @return {boolean}
 */
RecipeCart.prototype.checkout = function(version) {
  if (version < 0 || version > this.cursor) return false
  while (this.cursor > version) this.undo()
  this.history.length = version
  return true
}
