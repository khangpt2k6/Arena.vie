# One pipeline, three printers. Every level drops what must not print, sorts
# once by (due date, high priority first, create time, id), keeps the first
# task of each (description, due date) pair, then prints. Nesting is a
# preorder walk over the kept tasks, with an explicit stack so a chain of
# thousands of subtasks never meets Python's recursion limit.

ID, DESCRIPTION, DUE, CREATED, HIGH, ASSIGNEE, STATUS, PARENT = range(8)
MARK = {"pending": "[ ]", "started": "[~]"}


def order_key(task: List[str]) -> tuple:
    """Earlier due date, then high priority, then older, then smaller id."""
    high_first = 0 if task[HIGH] == "true" else 1
    return (task[DUE], high_first, int(task[CREATED]), int(task[ID]))


def line(task: List[str], depth: int) -> str:
    text = "  " * depth + MARK[task[STATUS]] + " " + task[ID] + " " + task[DESCRIPTION]
    text += " (due " + task[DUE] + ")"
    return text + " !" if task[HIGH] == "true" else text


def to_print(tasks: List[List[str]], hidden: Set[str]) -> List[List[str]]:
    """The tasks that print, sorted, with only the first of each duplicate."""
    open_tasks = [t for t in tasks if t[STATUS] != "completed" and t[ID] not in hidden]
    seen, kept = set(), []
    for task in sorted(open_tasks, key=order_key):
        if (task[DESCRIPTION], task[DUE]) not in seen:  # the earlier one wins
            seen.add((task[DESCRIPTION], task[DUE]))
            kept.append(task)
    return kept


def nested(kept: List[List[str]]) -> List[str]:
    """Each task, then its printed subtasks in order, at any depth."""
    printed = {task[ID] for task in kept}
    children = defaultdict(list)
    roots = []
    for task in kept:  # kept is sorted, so every child list is too
        if task[PARENT] in printed:
            children[task[PARENT]].append(task)
        else:
            roots.append(task)  # no parent, or its parent does not print
    out = []
    stack = [(task, 0) for task in reversed(roots)]
    while stack:
        task, depth = stack.pop()
        out.append(line(task, depth))
        stack.extend((child, depth + 1) for child in reversed(children[task[ID]]))
    return out


def assigned_subtrees(tasks: List[List[str]]) -> Set[str]:
    """Ids of assigned tasks and everything below them, through any status."""
    children = defaultdict(list)
    for task in tasks:
        children[task[PARENT]].append(task[ID])
    hidden = set()
    stack = [task[ID] for task in tasks if task[ASSIGNEE]]
    while stack:
        task_id = stack.pop()
        if task_id not in hidden:
            hidden.add(task_id)
            stack.extend(children[task_id])
    return hidden


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def printTasks(self, tasks: List[List[str]]) -> List[str]:
        return [line(task, 0) for task in to_print(tasks, set())]

    # ---- level 2 ----------------------------------------------------------
    def printTaskTree(self, tasks: List[List[str]]) -> List[str]:
        return nested(to_print(tasks, set()))

    # ---- level 3 ----------------------------------------------------------
    def printUnassigned(self, tasks: List[List[str]]) -> List[str]:
        return nested(to_print(tasks, assigned_subtrees(tasks)))
