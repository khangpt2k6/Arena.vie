// Level 1 walks down with the running sum from the root. A downward path that
// ends at a node and sums to the target starts right below an ancestor whose
// running sum is the node's minus the target, so a count of the running sums
// above the node answers that in one lookup. Level 2 treats the tree as an
// undirected graph and spreads out from start one minute at a time.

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

// ---- level 1 ----------------------------------------------------------
/**
 * @param {(number|null)[]} root
 * @param {number} targetSum
 * @return {number}
 */
var pathSum = function(root, targetSum) {
  // above: running sums of the nodes on the way down to this one, plus one 0
  // for a path that starts at the root. A running sum stays within 10^12,
  // far below 2^53, so plain numbers are exact keys.
  const tree = buildTree(root)
  const above = new Map([[0, 1]])
  let count = 0
  const stack = tree ? [[tree, 0]] : []
  while (stack.length) {
    const [node, sum] = stack.pop()
    if (node === null) {
      above.set(sum, above.get(sum) - 1)
      continue
    }
    const running = sum + node.val
    count += above.get(running - targetSum) ?? 0
    above.set(running, (above.get(running) ?? 0) + 1)
    stack.push([null, running])
    if (node.left) stack.push([node.left, running])
    if (node.right) stack.push([node.right, running])
  }
  return count
};

// ---- level 2 ----------------------------------------------------------
function neighbours(tree) {
  const graph = new Map([[tree.val, []]])
  const stack = [tree]
  while (stack.length) {
    const node = stack.pop()
    for (const child of [node.left, node.right]) {
      if (!child) continue
      graph.get(node.val).push(child.val)
      graph.set(child.val, [node.val])
      stack.push(child)
    }
  }
  return graph
}

/**
 * @param {(number|null)[]} root
 * @param {number} start
 * @return {number}
 */
var amountOfTime = function(root, start) {
  // Every node also gets its parent as a neighbour. Then spread from start
  // breadth first: the answer is the farthest node's minute.
  const graph = neighbours(buildTree(root))
  const minute = new Map([[start, 0]])
  const queue = [start]
  for (let head = 0; head < queue.length; head++) {
    const value = queue[head]
    for (const other of graph.get(value)) {
      if (minute.has(other)) continue
      minute.set(other, minute.get(value) + 1)
      queue.push(other)
    }
  }
  return minute.get(queue[queue.length - 1])
};
