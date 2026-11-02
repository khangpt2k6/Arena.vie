# Each method gets the tree as LeetCode prints it: a level order list with
# None for a missing child. Call build_tree(root) to get TreeNode objects.
# TreeNode, build_tree and next_rows are given at the bottom of the file.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def diameterOfBinaryTree(self, root: List[Optional[int]]) -> int:
        tree = build_tree(root)
        pass

    # ---- level 2 ----------------------------------------------------------
    def zigzagLevelOrder(self, root: List[Optional[int]]) -> List[List[int]]:
        tree = build_tree(root)
        pass

    # ---- level 3 ----------------------------------------------------------
    def connect(self, root: List[Optional[int]]) -> List[List[int]]:
        tree = build_tree(root)
        # Set next on every node, then leave this return as it is.

        return next_rows(tree)

    # ---- level 4 ----------------------------------------------------------
    def isValidBST(self, root: List[Optional[int]]) -> bool:
        tree = build_tree(root)
        pass


# ---- level 1 ----------------------------------------------------------
# Given helpers, no need to edit. Every node starts with next = None. Level 3
# sets it, and next_rows reads the tree back through those links so the
# judge can check them.


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right
        self.next = None


def build_tree(values: List[Optional[int]]) -> Optional[TreeNode]:
    if not values or values[0] is None:
        return None
    root = TreeNode(values[0])
    queue = deque([root])
    i = 1
    while queue and i < len(values):
        node = queue.popleft()
        if i < len(values) and values[i] is not None:
            node.left = TreeNode(values[i])
            queue.append(node.left)
        i += 1
        if i < len(values) and values[i] is not None:
            node.right = TreeNode(values[i])
            queue.append(node.right)
        i += 1
    return root


def next_rows(root: Optional[TreeNode]) -> List[List[int]]:
    """Each row's values, read by following next from its leftmost node."""
    rows = []
    start = root
    while start:
        row, below, node = [], None, start
        while node:
            row.append(node.val)
            if below is None:
                below = node.left or node.right
            node = node.next
        rows.append(row)
        start = below
    return rows
