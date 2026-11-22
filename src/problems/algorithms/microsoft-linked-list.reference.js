// A singly linked list with a sentinel in front and a pointer to the last
// node. The sentinel means inserting or deleting at index 0 is the same code
// as anywhere else, and the tail pointer makes addAtTail O(1).

class ListNode {
  constructor(val = 0, next = null) {
    this.val = val
    this.next = next
  }
}

class LinkedList {
  #dummy = new ListNode() // never holds a value, #dummy.next is the head
  #tail = this.#dummy // the last node, or #dummy when empty
  #size = 0

  /** The node at index - 1, the sentinel for index 0. */
  #nodeBefore(index) {
    let node = this.#dummy
    for (let i = 0; i < index; i++) node = node.next
    return node
  }

  // ---- level 1 ----------------------------------------------------------
  get(index) {
    if (index < 0 || index >= this.#size) return -1
    return this.#nodeBefore(index).next.val
  }

  addAtHead(val) {
    this.addAtIndex(0, val)
  }

  addAtTail(val) {
    this.#tail.next = new ListNode(val)
    this.#tail = this.#tail.next
    this.#size += 1
  }

  addAtIndex(index, val) {
    if (index < 0 || index > this.#size) return
    if (index === this.#size) {
      this.addAtTail(val)
      return
    }
    const before = this.#nodeBefore(index)
    before.next = new ListNode(val, before.next)
    this.#size += 1
  }

  deleteAtIndex(index) {
    if (index < 0 || index >= this.#size) return
    const before = this.#nodeBefore(index)
    if (before.next === this.#tail) this.#tail = before
    before.next = before.next.next
    this.#size -= 1
  }

  toList() {
    const values = []
    for (let node = this.#dummy.next; node; node = node.next) values.push(node.val)
    return values
  }

  // ---- level 2 ----------------------------------------------------------
  reverse() {
    if (this.#size > 1) this.reverseBetween(0, this.#size - 1)
  }

  reverseBetween(left, right) {
    const before = this.#nodeBefore(left)
    // Three pointer reversal of right - left + 1 nodes. When the loop ends
    // prev is the new first node of the run, node is whatever followed the
    // run, and first, the old first node, is now its last.
    const first = before.next
    let prev = null
    let node = first
    for (let i = left; i <= right; i++) {
      const next = node.next
      node.next = prev
      prev = node
      node = next
    }
    before.next = prev
    first.next = node
    if (node === null) this.#tail = first
  }

  // ---- level 3 ----------------------------------------------------------
  middle() {
    // Fast moves two steps for each step of slow, so slow is halfway when
    // fast runs out. On an even length it stops at the second middle.
    let slow = this.#dummy.next
    let fast = slow
    if (slow === null) return -1
    while (fast && fast.next) {
      slow = slow.next
      fast = fast.next.next
    }
    return slow.val
  }

  rotate(k) {
    if (this.#size < 2) return
    k %= this.#size
    if (k === 0) return
    // The last k nodes move to the front: cut after node size - k - 1.
    const newTail = this.#nodeBefore(this.#size - k)
    const newHead = newTail.next
    this.#tail.next = this.#dummy.next
    this.#dummy.next = newHead
    newTail.next = null
    this.#tail = newTail
  }

  // ---- level 4 ----------------------------------------------------------
  insertionSort() {
    // Take the nodes off one by one and splice each into its place in a
    // second, sorted chain. Equal values keep their order.
    const sortedFront = new ListNode()
    let node = this.#dummy.next
    while (node) {
      const following = node.next
      let spot = sortedFront
      while (spot.next && spot.next.val <= node.val) spot = spot.next
      node.next = spot.next
      spot.next = node
      node = following
    }
    this.#relink(sortedFront.next)
  }

  deleteDuplicates() {
    // The list is sorted, so copies sit together. Keep a node only when its
    // run of equal values has length one.
    const kept = new ListNode()
    let last = kept
    let node = this.#dummy.next
    while (node) {
      let runEnd = node
      while (runEnd.next && runEnd.next.val === node.val) runEnd = runEnd.next
      if (runEnd === node) {
        last.next = node
        last = node
      }
      node = runEnd.next
    }
    last.next = null
    this.#relink(kept.next)
  }

  #relink(head) {
    // Hang a rebuilt chain back on the sentinel, then recount the size and
    // find the new last node.
    this.#dummy.next = head
    this.#tail = this.#dummy
    this.#size = 0
    while (this.#tail.next) {
      this.#tail = this.#tail.next
      this.#size += 1
    }
  }
}
