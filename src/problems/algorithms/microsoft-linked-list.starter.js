/**
 * @param {number} val
 * @param {ListNode} next
 */
function ListNode(val, next) {
  this.val = val === undefined ? 0 : val
  this.next = next === undefined ? null : next
}

var LinkedList = function() {

};

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number} index
 * @return {number}
 */
LinkedList.prototype.get = function(index) {

};

/**
 * @param {number} val
 * @return {void}
 */
LinkedList.prototype.addAtHead = function(val) {

};

/**
 * @param {number} val
 * @return {void}
 */
LinkedList.prototype.addAtTail = function(val) {

};

/**
 * @param {number} index
 * @param {number} val
 * @return {void}
 */
LinkedList.prototype.addAtIndex = function(index, val) {

};

/**
 * @param {number} index
 * @return {void}
 */
LinkedList.prototype.deleteAtIndex = function(index) {

};

/**
 * @return {number[]}
 */
LinkedList.prototype.toList = function() {

};

// ---- level 2 ----------------------------------------------------------
/**
 * @return {void}
 */
LinkedList.prototype.reverse = function() {

};

/**
 * @param {number} left
 * @param {number} right
 * @return {void}
 */
LinkedList.prototype.reverseBetween = function(left, right) {

};

// ---- level 3 ----------------------------------------------------------
/**
 * @return {number}
 */
LinkedList.prototype.middle = function() {

};

/**
 * @param {number} k
 * @return {void}
 */
LinkedList.prototype.rotate = function(k) {

};

// ---- level 4 ----------------------------------------------------------
/**
 * @return {void}
 */
LinkedList.prototype.insertionSort = function() {

};

/**
 * @return {void}
 */
LinkedList.prototype.deleteDuplicates = function() {

};

/**
 * Your LinkedList object will be instantiated and called as such:
 * var obj = new LinkedList()
 * var param_1 = obj.get(index)
 * obj.addAtHead(val)
 * obj.addAtTail(val)
 * obj.addAtIndex(index, val)
 * obj.deleteAtIndex(index)
 * var param_6 = obj.toList()
 * obj.reverse()
 * obj.reverseBetween(left, right)
 * var param_9 = obj.middle()
 * obj.rotate(k)
 * obj.insertionSort()
 * obj.deleteDuplicates()
 */
