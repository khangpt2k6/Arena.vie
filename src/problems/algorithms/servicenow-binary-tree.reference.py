# Level 1 walks down with the running sum from the root. A downward path that
# ends at a node and sums to the target starts right below an ancestor whose
# running sum is the node's minus the target, so a count of the running sums
# above the node answers that in one lookup. Level 2 treats the tree as an
# undirected graph and spreads out from start one minute at a time.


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


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def pathSum(self, root: List[Optional[int]], targetSum: int) -> int:
        # above[s]: nodes on the way down to this one whose running sum is s,
        # plus one 0 for a path that starts at the root. An explicit stack,
        # with a None marker that takes a node's sum back out once its subtree
        # is done, so a 1,000 node chain needs no deep recursion.
        tree = build_tree(root)
        above = Counter({0: 1})
        count = 0
        stack = [(tree, 0)] if tree else []
        while stack:
            node, running = stack.pop()
            if node is None:
                above[running] -= 1
                continue
            running += node.val
            count += above[running - targetSum]
            above[running] += 1
            stack.append((None, running))
            for child in (node.left, node.right):
                if child:
                    stack.append((child, running))
        return count

    # ---- level 2 ----------------------------------------------------------
    def amountOfTime(self, root: List[Optional[int]], start: int) -> int:
        # Every node also gets its parent as a neighbour. Then spread from
        # start breadth first: the answer is the farthest node's minute.
        graph = self.neighbours(build_tree(root))
        minute = {start: 0}
        queue = deque([start])
        while queue:
            value = queue.popleft()
            for other in graph[value]:
                if other not in minute:
                    minute[other] = minute[value] + 1
                    queue.append(other)
        return max(minute.values())

    def neighbours(self, tree: TreeNode) -> Dict[int, List[int]]:
        graph = defaultdict(list)
        stack = [tree]
        while stack:
            node = stack.pop()
            for child in (node.left, node.right):
                if child:
                    graph[node.val].append(child.val)
                    graph[child.val].append(node.val)
                    stack.append(child)
        return graph
