# Four binary tree questions on one tree type. Diameter and BST validation
# each push one value through the tree (a height up, a range down). Zigzag
# and next pointers both walk the tree one row at a time, and the next
# pointer level keeps O(1) extra space by walking the row it already linked.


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


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def diameterOfBinaryTree(self, root: List[Optional[int]]) -> int:
        # Each node returns its height in edges, -1 for a missing child. The
        # longest path that turns at a node is both heights plus two edges.
        best = 0

        def height(node):
            nonlocal best
            if node is None:
                return -1
            left, right = height(node.left), height(node.right)
            best = max(best, left + right + 2)
            return max(left, right) + 1

        height(build_tree(root))
        return best

    # ---- level 2 ----------------------------------------------------------
    def zigzagLevelOrder(self, root: List[Optional[int]]) -> List[List[int]]:
        # Collect each row left to right, and reverse every second one.
        tree = build_tree(root)
        rows = []
        row = [tree] if tree else []
        while row:
            values = [node.val for node in row]
            rows.append(values if len(rows) % 2 == 0 else values[::-1])
            row = [child for node in row for child in (node.left, node.right) if child]
        return rows

    # ---- level 3 ----------------------------------------------------------
    def connect(self, root: List[Optional[int]]) -> List[List[int]]:
        # Walk a linked row through its next pointers and chain its children
        # behind a dummy head. The dummy's next is the row below's leftmost.
        tree = build_tree(root)
        start = tree
        while start:
            head = tail = TreeNode()
            node = start
            while node:
                for child in (node.left, node.right):
                    if child:
                        tail.next = child
                        tail = child
                node = node.next
            start = head.next
        return next_rows(tree)

    # ---- level 4 ----------------------------------------------------------
    def isValidBST(self, root: List[Optional[int]]) -> bool:
        # Every node narrows the open range its subtree has to fit in. Going
        # left caps it at the node's value, going right floors it there.
        stack = [(build_tree(root), None, None)]
        while stack:
            node, low, high = stack.pop()
            if node is None:
                continue
            if (low is not None and node.val <= low) or (high is not None and node.val >= high):
                return False
            stack.append((node.left, low, node.val))
            stack.append((node.right, node.val, high))
        return True
