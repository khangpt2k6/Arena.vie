// Each function gets the tree as LeetCode prints it: a level order array with
// null for a missing child. Call buildTree(root) to get TreeNode objects.
// TreeNode, buildTree and nextRows are given at the bottom of the file.

// ---- level 1 ----------------------------------------------------------
/**
 * @param {(number|null)[]} root
 * @return {number}
 */
var diameterOfBinaryTree = function(root) {
  const tree = buildTree(root)

};

// ---- level 2 ----------------------------------------------------------
/**
 * @param {(number|null)[]} root
 * @return {number[][]}
 */
var zigzagLevelOrder = function(root) {
  const tree = buildTree(root)

};

// ---- level 3 ----------------------------------------------------------
/**
 * @param {(number|null)[]} root
 * @return {number[][]}
 */
var connect = function(root) {
  const tree = buildTree(root)
  // Set next on every node, then leave this return as it is.

  return nextRows(tree)
};

// ---- level 4 ----------------------------------------------------------
/**
 * @param {(number|null)[]} root
 * @return {boolean}
 */
var isValidBST = function(root) {
  const tree = buildTree(root)

};

// ---- level 1 ----------------------------------------------------------
// Given helpers, no need to edit. Every node starts with next = null. Level 3
// sets it, and nextRows reads the tree back through those links so the judge
// can check them.

function TreeNode(val, left, right) {
  this.val = val === undefined ? 0 : val
  this.left = left === undefined ? null : left
  this.right = right === undefined ? null : right
  this.next = null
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

/**
 * Each row's values, read by following next from its leftmost node.
 * @param {TreeNode|null} root
 * @return {number[][]}
 */
function nextRows(root) {
  const rows = []
  let start = root
  while (start !== null) {
    const row = []
    let below = null
    for (let node = start; node !== null; node = node.next) {
      row.push(node.val)
      if (below === null) below = node.left || node.right
    }
    rows.push(row)
    start = below
  }
  return rows
}
