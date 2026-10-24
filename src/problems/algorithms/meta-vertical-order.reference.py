# A binary tree seen from the side, then column by column. All three walk the
# tree breadth first, so each node is met in row order and, inside a row,
# from left to right. That order is exactly what levels 1 and 2 ask for, and
# level 3 only adds a sort inside each (column, row) cell.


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


def by_rows(tree):
    """Yield (node, row, column) breadth first, left to right inside a row."""
    if tree is None:
        return
    queue = deque([(tree, 0, 0)])
    while queue:
        node, row, col = queue.popleft()
        yield node, row, col
        if node.left:
            queue.append((node.left, row + 1, col - 1))
        if node.right:
            queue.append((node.right, row + 1, col + 1))


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def rightSideView(self, root: List[Optional[int]]) -> List[int]:
        # Breadth first, so the last node seen in a row is its rightmost one.
        view = []
        for node, row, _ in by_rows(build_tree(root)):
            if row == len(view):
                view.append(node.val)
            else:
                view[row] = node.val
        return view

    # ---- level 2 ----------------------------------------------------------
    def verticalOrder(self, root: List[Optional[int]]) -> List[List[int]]:
        # Breadth first order already puts higher rows first and, inside a
        # row, left before right. Append in that order and never sort.
        columns = defaultdict(list)
        for node, _, col in by_rows(build_tree(root)):
            columns[col].append(node.val)
        if not columns:
            return []
        return [columns[col] for col in range(min(columns), max(columns) + 1)]

    # ---- level 3 ----------------------------------------------------------
    def verticalTraversal(self, root: List[Optional[int]]) -> List[List[int]]:
        # Same walk, but nodes sharing a row and a column are ordered by
        # value. Sorting (column, row, value) triples does all of it at once.
        cells = sorted((col, row, node.val) for node, row, col in by_rows(build_tree(root)))
        result = []
        last_col = None
        for col, _, val in cells:
            if col != last_col:
                result.append([])
                last_col = col
            result[-1].append(val)
        return result
