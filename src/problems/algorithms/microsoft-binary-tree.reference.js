// Four binary tree questions on one tree type. Diameter and BST validation
// each push one value through the tree (a height up, a range down). Zigzag
// and next pointers both walk the tree one row at a time, and the next
// pointer level keeps O(1) extra space by walking the row it already linked.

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

// ---- level 1 ----------------------------------------------------------
/**
 * @param {(number|null)[]} root
 * @return {number}
 */
var diameterOfBinaryTree = function(root) {
  // Each node returns its height in edges, -1 for a missing child. The
  // longest path that turns at a node is both heights plus two edges.
  let best = 0
  const height = (node) => {
    if (node === null) return -1
    const left = height(node.left)
    const right = height(node.right)
    best = Math.max(best, left + right + 2)
    return Math.max(left, right) + 1
  }
  height(buildTree(root))
  return best
};

// ---- level 2 ----------------------------------------------------------
/**
 * @param {(number|null)[]} root
 * @return {number[][]}
 */
var zigzagLevelOrder = function(root) {
  // Collect each row left to right, and reverse every second one.
  const tree = buildTree(root)
  const rows = []
  let row = tree ? [tree] : []
  while (row.length) {
    const values = row.map((node) => node.val)
    rows.push(rows.length % 2 === 0 ? values : values.reverse())
    row = row.flatMap((node) => [node.left, node.right]).filter((child) => child !== null)
  }
  return rows
};

// ---- level 3 ----------------------------------------------------------
/**
 * @param {(number|null)[]} root
 * @return {number[][]}
 */
var connect = function(root) {
  // Walk a linked row through its next pointers and chain its children
  // behind a dummy head. The dummy's next is the row below's leftmost.
  const tree = buildTree(root)
  let start = tree
  while (start !== null) {
    const head = new TreeNode()
    let tail = head
    for (let node = start; node !== null; node = node.next) {
      for (const child of [node.left, node.right]) {
        if (child !== null) {
          tail.next = child
          tail = child
        }
      }
    }
    start = head.next
  }
  return nextRows(tree)
};

// ---- level 4 ----------------------------------------------------------
/**
 * @param {(number|null)[]} root
 * @return {boolean}
 */
var isValidBST = function(root) {
  // Every node narrows the open range its subtree has to fit in. Going
  // left caps it at the node's value, going right floors it there.
  const stack = [[buildTree(root), null, null]]
  while (stack.length) {
    const [node, low, high] = stack.pop()
    if (node === null) continue
    if ((low !== null && node.val <= low) || (high !== null && node.val >= high)) return false
    stack.push([node.left, low, node.val])
    stack.push([node.right, node.val, high])
  }
  return true
};
