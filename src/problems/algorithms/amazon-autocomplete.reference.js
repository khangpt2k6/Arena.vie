// A trie. Every node is a prefix; a word lives on the node where it ends.
// Level 1 walks to the prefix and lists its subtree in letter order, which is
// already sorted order. Level 2 keeps, on every node, the three smallest
// words below it, so a keystroke is one step and a copy. Level 3 ranks the
// subtree by how often each word was picked.

class TrieNode {
  constructor() {
    this.children = new Map()
    this.word = null // the word that ends here, if any
    this.best = [] // the 3 smallest words in this subtree, sorted
  }
}

var Autocomplete = function() {
  this.root = new TrieNode()
  this.picks = new Map() // word -> times selected; holds every inserted word
}

Autocomplete.prototype._node = function(prefix) {
  let node = this.root
  for (const ch of prefix) {
    node = node.children.get(ch)
    if (!node) return null
  }
  return node
}

Autocomplete.prototype._words = function(node) {
  // Pre-order with children in letter order: a word comes before its
  // extensions and "ab..." before "ac...", which is sorted order.
  const out = []
  const stack = [node]
  while (stack.length) {
    const current = stack.pop()
    if (current.word !== null) out.push(current.word)
    const keys = [...current.children.keys()].sort().reverse()
    for (const ch of keys) stack.push(current.children.get(ch))
  }
  return out
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} word
 * @return {void}
 */
Autocomplete.prototype.insert = function(word) {
  if (this.picks.has(word)) return
  this.picks.set(word, 0)
  let node = this.root
  for (const ch of word) {
    if (!node.children.has(ch)) node.children.set(ch, new TrieNode())
    node = node.children.get(ch)
    const best = node.best
    if (best.length < 3 || word < best[best.length - 1]) {
      let i = best.length
      while (i > 0 && best[i - 1] > word) i--
      best.splice(i, 0, word)
      if (best.length > 3) best.length = 3
    }
  }
  node.word = word
}

/**
 * @param {string} prefix
 * @return {string[]}
 */
Autocomplete.prototype.find = function(prefix) {
  const node = this._node(prefix)
  return node ? this._words(node) : []
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string} query
 * @return {string[][]}
 */
Autocomplete.prototype.typeAhead = function(query) {
  const result = []
  let node = this.root
  for (const ch of query) {
    node = node ? node.children.get(ch) || null : null
    result.push(node ? [...node.best] : [])
  }
  return result
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {string} word
 * @return {void}
 */
Autocomplete.prototype.select = function(word) {
  this.insert(word)
  this.picks.set(word, this.picks.get(word) + 1)
}

/**
 * @param {string} prefix
 * @param {number} k
 * @return {string[]}
 */
Autocomplete.prototype.top = function(prefix, k) {
  const node = this._node(prefix)
  if (!node) return []
  const words = this._words(node)
  words.sort((a, b) => this.picks.get(b) - this.picks.get(a) || (a < b ? -1 : a > b ? 1 : 0))
  return words.slice(0, k)
}
