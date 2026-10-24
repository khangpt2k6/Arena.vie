/**
 * Given by the interviewer. Do not change it. Yields its values in strictly
 * increasing order, each one once.
 */
class ListIterator {
  constructor(values) {
    this.values = values
    this.index = 0
  }

  hasNext() {
    return this.index < this.values.length
  }

  next() {
    if (!this.hasNext()) throw new Error('No elements left')
    const value = this.values[this.index]
    this.index += 1
    return value
  }
}

/**
 * @param {...number[]} lists
 */
var UnionIterator = function(...lists) {
  // Level 1 always passes two lists. Read the values only through these
  // iterators, never through the lists themselves.
  this.iterators = lists.map((values) => new ListIterator(values))
};

// ---- level 1 ----------------------------------------------------------
/**
 * @return {boolean}
 */
UnionIterator.prototype.hasNext = function() {

};

/**
 * @return {number}
 */
UnionIterator.prototype.next = function() {

};

// ---- level 2 ----------------------------------------------------------
// The constructor now gets any number of lists, none included. hasNext and
// next keep their meaning.

/**
 * Your UnionIterator object will be instantiated and called as such:
 * var obj = new UnionIterator(...lists)
 * var param_1 = obj.hasNext()
 * var param_2 = obj.next()
 */
