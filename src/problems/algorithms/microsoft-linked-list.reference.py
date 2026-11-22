# A singly linked list with a sentinel in front and a pointer to the last
# node. The sentinel means inserting or deleting at index 0 is the same code
# as anywhere else, and the tail pointer makes addAtTail O(1).
from typing import List, Optional


class ListNode:
    def __init__(self, val: int = 0, next: "Optional[ListNode]" = None):
        self.val = val
        self.next = next


class LinkedList:

    def __init__(self):
        self._dummy = ListNode()  # never holds a value, _dummy.next is the head
        self._tail = self._dummy  # the last node, or _dummy when empty
        self._size = 0

    def _node_before(self, index: int) -> ListNode:
        """The node at index - 1, the sentinel for index 0."""
        node = self._dummy
        for _ in range(index):
            node = node.next
        return node

    # ---- level 1 ----------------------------------------------------------
    def get(self, index: int) -> int:
        if index < 0 or index >= self._size:
            return -1
        return self._node_before(index).next.val

    def addAtHead(self, val: int) -> None:
        self.addAtIndex(0, val)

    def addAtTail(self, val: int) -> None:
        self._tail.next = ListNode(val)
        self._tail = self._tail.next
        self._size += 1

    def addAtIndex(self, index: int, val: int) -> None:
        if index < 0 or index > self._size:
            return
        if index == self._size:
            self.addAtTail(val)
            return
        before = self._node_before(index)
        before.next = ListNode(val, before.next)
        self._size += 1

    def deleteAtIndex(self, index: int) -> None:
        if index < 0 or index >= self._size:
            return
        before = self._node_before(index)
        if before.next is self._tail:
            self._tail = before
        before.next = before.next.next
        self._size -= 1

    def toList(self) -> List[int]:
        values = []
        node = self._dummy.next
        while node:
            values.append(node.val)
            node = node.next
        return values

    # ---- level 2 ----------------------------------------------------------
    def reverse(self) -> None:
        if self._size > 1:
            self.reverseBetween(0, self._size - 1)

    def reverseBetween(self, left: int, right: int) -> None:
        before = self._node_before(left)
        # Three pointer reversal of right - left + 1 nodes. When the loop ends
        # prev is the new first node of the run, node is whatever followed
        # the run, and first, the old first node, is now its last.
        first = before.next
        prev, node = None, first
        for _ in range(right - left + 1):
            node.next, prev, node = prev, node, node.next
        before.next = prev
        first.next = node
        if node is None:
            self._tail = first

    # ---- level 3 ----------------------------------------------------------
    def middle(self) -> int:
        # Fast moves two steps for each step of slow, so slow is halfway
        # when fast runs out. On an even length it stops at the second middle.
        slow = fast = self._dummy.next
        if slow is None:
            return -1
        while fast and fast.next:
            slow = slow.next
            fast = fast.next.next
        return slow.val

    def rotate(self, k: int) -> None:
        if self._size < 2:
            return
        k %= self._size
        if k == 0:
            return
        # The last k nodes move to the front: cut after node size - k - 1.
        new_tail = self._node_before(self._size - k)
        new_head = new_tail.next
        self._tail.next = self._dummy.next
        self._dummy.next = new_head
        new_tail.next = None
        self._tail = new_tail

    # ---- level 4 ----------------------------------------------------------
    def insertionSort(self) -> None:
        # Take the nodes off one by one and splice each into its place in a
        # second, sorted chain. Equal values keep their order.
        sorted_front = ListNode()
        node = self._dummy.next
        while node:
            following = node.next
            spot = sorted_front
            while spot.next and spot.next.val <= node.val:
                spot = spot.next
            node.next, spot.next = spot.next, node
            node = following
        self._relink(sorted_front.next)

    def deleteDuplicates(self) -> None:
        # The list is sorted, so copies sit together. Keep a node only when
        # its run of equal values has length one.
        kept = ListNode()
        last = kept
        node = self._dummy.next
        while node:
            run_end = node
            while run_end.next and run_end.next.val == node.val:
                run_end = run_end.next
            if run_end is node:
                last.next = node
                last = node
            node = run_end.next
        last.next = None
        self._relink(kept.next)

    def _relink(self, head: Optional[ListNode]) -> None:
        # Hang a rebuilt chain back on the sentinel, then recount the size
        # and find the new last node.
        self._dummy.next = head
        self._tail = self._dummy
        self._size = 0
        while self._tail.next:
            self._tail = self._tail.next
            self._size += 1
