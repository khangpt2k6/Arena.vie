// A tree of nodes, one per directory or file. A directory maps child names to
// nodes and a file holds its content, so every call walks the path once, one
// name at a time, and never scans the rest of the tree.

class Node {
  constructor(isFile = false) {
    this.isFile = isFile
    this.children = new Map() // empty for a file
    this.content = [] // pieces, joined on read
  }
}

// "/" is the root, "/a/b" is ["a", "b"].
const split = (path) => path.split('/').filter((name) => name)

const sameStart = (names, prefix) =>
  names.length >= prefix.length && prefix.every((name, i) => names[i] === name)

class FileSystem {
  #root = new Node()

  #find(names) {
    let node = this.#root
    for (const name of names) {
      if (node.isFile || !node.children.has(name)) return null
      node = node.children.get(name)
    }
    return node
  }

  /** The node at names, creating every missing directory on the way. */
  #walk(names) {
    let node = this.#root
    for (const name of names) {
      if (!node.children.has(name)) node.children.set(name, new Node())
      node = node.children.get(name)
    }
    return node
  }

  // ---- level 1 ----------------------------------------------------------
  ls(path) {
    const names = split(path)
    const node = this.#find(names)
    if (node.isFile) return [names[names.length - 1]]
    // Plain code point order, the same as Python's sorted().
    return [...node.children.keys()].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
  }

  mkdir(path) {
    this.#walk(split(path))
  }

  addContentToFile(filePath, content) {
    const names = split(filePath)
    const parent = this.#walk(names.slice(0, -1))
    const name = names[names.length - 1]
    if (!parent.children.has(name)) parent.children.set(name, new Node(true))
    // Appending pieces keeps a long run of small appends linear.
    parent.children.get(name).content.push(content)
  }

  readContentFromFile(filePath) {
    const node = this.#find(split(filePath))
    const joined = node.content.join('')
    node.content = [joined]
    return joined
  }

  // ---- level 2 ----------------------------------------------------------
  rm(path) {
    const names = split(path)
    const parent = this.#find(names.slice(0, -1))
    const name = names[names.length - 1]
    if (!parent || parent.isFile || !parent.children.has(name)) return false
    // Unlinking the node drops its whole subtree with it.
    parent.children.delete(name)
    return true
  }

  du(path) {
    const node = this.#find(split(path))
    if (!node) return -1
    let total = 0
    const stack = [node]
    while (stack.length) {
      const current = stack.pop()
      if (current.isFile) for (const piece of current.content) total += piece.length
      for (const child of current.children.values()) stack.push(child)
    }
    return total
  }

  // ---- level 3 ----------------------------------------------------------
  mv(src, dst) {
    const source = split(src)
    const target = split(dst)
    // A directory cannot move inside itself, and "/" never moves.
    if (!source.length || sameStart(target, source)) return false
    const srcParent = this.#find(source.slice(0, -1))
    const srcName = source[source.length - 1]
    if (!srcParent || srcParent.isFile || !srcParent.children.has(srcName)) return false
    const dstParent = this.#find(target.slice(0, -1))
    const dstName = target[target.length - 1]
    if (!dstParent || dstParent.isFile || dstParent.children.has(dstName)) return false
    // One pointer moves, however big the subtree under it is.
    dstParent.children.set(dstName, srcParent.children.get(srcName))
    srcParent.children.delete(srcName)
    return true
  }
}
