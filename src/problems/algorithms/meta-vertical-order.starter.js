// Each function gets the tree as LeetCode prints it: a level order array with
// null for a missing child. Call buildTree(root) to get TreeNode objects.
// TreeNode and buildTree are given at the bottom of the file.

// ---- level 1 ----------------------------------------------------------
/**
 * @param {(number|null)[]} root
 * @return {number[]}
 */
var rightSideView = function(root) {
  const tree = buildTree(root)

};

// ---- level 2 ----------------------------------------------------------
/**
 * @param {(number|null)[]} root
 * @return {number[][]}
 */
var verticalOrder = function(root) {
  const tree = buildTree(root)

};

// ---- level 3 ----------------------------------------------------------
/**
 * @param {(number|null)[]} root
 * @return {number[][]}
 */
var verticalTraversal = function(root) {
  const tree = buildTree(root)

};

// ---- level 1 ----------------------------------------------------------
// Given helpers, no need to edit.

function TreeNode(val, left, right) {
  this.val = val === undefined ? 0 : val
  this.left = left === undefined ? null : left
  this.right = right === undefined ? null : right
}

/**
 * @param {(number|null)[]} values
 * @return {TreeNode|null}
 */
function buildTree(values) {
  if (!values.length || values[0] === null) return null
  const root = new TreeNode(values[0])
  const queue = [root]
  let head = 0
  let i = 1
  while (head < queue.length && i < values.length) {
    const node = queue[head++]
    if (i < values.length && values[i] !== null) {
      node.left = new TreeNode(values[i])
      queue.push(node.left)
    }
    i += 1
    if (i < values.length && values[i] !== null) {
      node.right = new TreeNode(values[i])
      queue.push(node.right)
    }
    i += 1
  }
  return root
}
