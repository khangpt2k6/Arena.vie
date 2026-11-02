# Each method gets the tree as LeetCode prints it: a level order list with
# None for a missing child. Call build_tree(root) to get TreeNode objects.
# TreeNode and build_tree are given at the bottom of the file.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def rightSideView(self, root: List[Optional[int]]) -> List[int]:
        tree = build_tree(root)
        pass

    # ---- level 2 ----------------------------------------------------------
    def verticalOrder(self, root: List[Optional[int]]) -> List[List[int]]:
        tree = build_tree(root)
        pass

    # ---- level 3 ----------------------------------------------------------
    def verticalTraversal(self, root: List[Optional[int]]) -> List[List[int]]:
        tree = build_tree(root)
        pass


# ---- level 1 ----------------------------------------------------------
# Given helpers, no need to edit.


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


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
