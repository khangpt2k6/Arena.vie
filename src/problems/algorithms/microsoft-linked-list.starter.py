from typing import List, Optional


class ListNode:
    def __init__(self, val: int = 0, next: "Optional[ListNode]" = None):
        self.val = val
        self.next = next


class LinkedList:

    def __init__(self):
        pass

    # ---- level 1 ----------------------------------------------------------
    def get(self, index: int) -> int:
        pass

    def addAtHead(self, val: int) -> None:
        pass

    def addAtTail(self, val: int) -> None:
        pass

    def addAtIndex(self, index: int, val: int) -> None:
        pass

    def deleteAtIndex(self, index: int) -> None:
        pass

    def toList(self) -> List[int]:
        pass

    # ---- level 2 ----------------------------------------------------------
    def reverse(self) -> None:
        pass

    def reverseBetween(self, left: int, right: int) -> None:
        pass

    # ---- level 3 ----------------------------------------------------------
    def middle(self) -> int:
        pass

    def rotate(self, k: int) -> None:
        pass

    # ---- level 4 ----------------------------------------------------------
    def insertionSort(self) -> None:
        pass

    def deleteDuplicates(self) -> None:
        pass


# Your LinkedList object will be instantiated and called as such:
# obj = LinkedList()
# param_1 = obj.get(index)
# obj.addAtHead(val)
# obj.addAtTail(val)
# obj.addAtIndex(index, val)
# obj.deleteAtIndex(index)
# param_6 = obj.toList()
# obj.reverse()
# obj.reverseBetween(left, right)
# param_9 = obj.middle()
# obj.rotate(k)
# obj.insertionSort()
# obj.deleteDuplicates()
