// A tree of items under one invisible root. Each item keeps its parent and an
// ordered list of children, and a Map from id to item makes every lookup by id
// a hash hit instead of a search through the tree. Rendering walks the tree
// depth first with an explicit stack, so deep nesting cannot overflow it.

function makeItem(id, text, parent) {
  return { id, text, done: false, parent, children: [] }
}

var TodoList = function() {
  this.root = makeItem(0, '', null)
  this.items = new Map()
  this.nextId = 1
}

TodoList.prototype.insertUnder = function(parent, text, position) {
  const item = makeItem(this.nextId, text, parent)
  this.nextId += 1
  // splice clamps a start past the end to an append.
  parent.children.splice(position, 0, item)
  this.items.set(item.id, item)
  return item.id
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} text
 * @param {number} position
 * @return {number}
 */
TodoList.prototype.add = function(text, position) {
  return this.insertUnder(this.root, text, position)
}

/**
 * @param {number} id
 * @return {void}
 */
TodoList.prototype.markDone = function(id) {
  this.items.get(id).done = true
}

/**
 * @param {number} id
 * @return {void}
 */
TodoList.prototype.markUndone = function(id) {
  this.items.get(id).done = false
}

/**
 * @return {string[]}
 */
TodoList.prototype.render = function() {
  const lines = []
  // [item, depth], children pushed in reverse so the first pops first.
  const stack = this.root.children.map((child) => [child, 0]).reverse()
  while (stack.length > 0) {
    const [item, depth] = stack.pop()
    lines.push('  '.repeat(depth) + (item.done ? '[x] ' : '[ ] ') + item.text)
    for (let at = item.children.length - 1; at >= 0; at -= 1) {
      stack.push([item.children[at], depth + 1])
    }
  }
  return lines
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number} parentId
 * @param {string} text
 * @param {number} position
 * @return {number}
 */
TodoList.prototype.addChild = function(parentId, text, position) {
  return this.insertUnder(this.items.get(parentId), text, position)
}

/**
 * @param {number} id
 * @return {boolean}
 */
TodoList.prototype.removeItem = function(id) {
  const item = this.items.get(id)
  if (item === undefined) return false
  const siblings = item.parent.children
  siblings.splice(siblings.indexOf(item), 1)
  // Forget the whole subtree, or a later call could reach a removed id.
  const stack = [item]
  while (stack.length > 0) {
    const node = stack.pop()
    this.items.delete(node.id)
    for (const child of node.children) stack.push(child)
  }
  return true
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number} id
 * @return {boolean}
 */
TodoList.prototype.indent = function(id) {
  const item = this.items.get(id)
  const siblings = item.parent.children
  const index = siblings.indexOf(item)
  if (index === 0) return false
  const above = siblings[index - 1]
  siblings.splice(index, 1)
  above.children.push(item)
  item.parent = above
  return true
}

/**
 * @param {number} id
 * @return {boolean}
 */
TodoList.prototype.outdent = function(id) {
  const item = this.items.get(id)
  const parent = item.parent
  if (parent === this.root) return false
  const grand = parent.parent
  parent.children.splice(parent.children.indexOf(item), 1)
  grand.children.splice(grand.children.indexOf(parent) + 1, 0, item)
  item.parent = grand
  return true
}
