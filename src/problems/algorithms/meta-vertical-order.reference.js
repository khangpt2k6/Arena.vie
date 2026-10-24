// A binary tree seen from the side, then column by column. All three walk the
// tree breadth first, so each node is met in row order and, inside a row,
// from left to right. That order is exactly what levels 1 and 2 ask for, and
// level 3 only adds a sort inside each (column, row) cell.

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

/** Every node as [node, row, column], breadth first, left to right inside a row. */
function byRows(tree) {
  if (tree === null) return []
  const order = [[tree, 0, 0]]
  for (let head = 0; head < order.length; head++) {
    const [node, row, col] = order[head]
    if (node.left) order.push([node.left, row + 1, col - 1])
    if (node.right) order.push([node.right, row + 1, col + 1])
  }
  return order
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {(number|null)[]} root
 * @return {number[]}
 */
var rightSideView = function(root) {
  // Breadth first, so the last node seen in a row is its rightmost one.
  const view = []
  for (const [node, row] of byRows(buildTree(root))) view[row] = node.val
  return view
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {(number|null)[]} root
 * @return {number[][]}
 */
var verticalOrder = function(root) {
  // Breadth first order already puts higher rows first and, inside a row,
  // left before right. Append in that order and never sort.
  const columns = new Map()
  let low = 0
  let high = -1
  for (const [node, , col] of byRows(buildTree(root))) {
    if (!columns.has(col)) columns.set(col, [])
    columns.get(col).push(node.val)
    if (high < low) {
      low = col
      high = col
    }
    low = Math.min(low, col)
    high = Math.max(high, col)
  }
  const result = []
  for (let col = low; col <= high; col++) result.push(columns.get(col))
  return result
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {(number|null)[]} root
 * @return {number[][]}
 */
var verticalTraversal = function(root) {
  // Same walk, but nodes sharing a row and a column are ordered by value.
  // Sorting [column, row, value] triples does all of it at once.
  const cells = byRows(buildTree(root)).map(([node, row, col]) => [col, row, node.val])
  cells.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2])
  const result = []
  let lastCol = null
  for (const [col, , val] of cells) {
    if (col !== lastCol) {
      result.push([])
      lastCol = col
    }
    result[result.length - 1].push(val)
  }
  return result
}
