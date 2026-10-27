# One pipeline, three printers. The tasks come from an export, so each one is
# cleaned once up front: a missing key, "" and None all mean "not set", ids,
# parent ids and create times may be numbers or digit strings, and "false" is
# a string that is truthy. After that every level drops what must not print,
# sorts once by (due date, high priority first, create time, id), keeps the
# first task of each (description, due date) pair, then prints. Nesting is a
# preorder walk over the kept tasks, with an explicit stack so a chain of
# thousands of subtasks never meets Python's recursion limit.

MARK = {"pending": "[ ]", "started": "[~]"}


def blank(value) -> bool:
    return value is None or value == ""


def clean(raw: dict) -> dict:
    """One task with every field present and typed."""
    high = raw.get("is_high_priority")
    parent = raw.get("parent_id")
    return {
        "id": int(raw["id"]),
        "description": raw["description"],
        "due": None if blank(raw.get("due_date")) else raw["due_date"],
        "created": int(raw["create_time"]),
        "high": high is True or high == "true",
        "assignee": None if blank(raw.get("assignee")) else raw["assignee"],
        "status": "pending" if blank(raw.get("status")) else raw["status"],
        "parent": None if blank(parent) else int(parent),
    }


def order_key(task: dict) -> tuple:
    """Dated tasks first, earliest first, then high priority, then older, then smaller id."""
    return (task["due"] is None, task["due"] or "", not task["high"], task["created"], task["id"])


def line(task: dict, depth: int) -> str:
    due = "due " + task["due"] if task["due"] else "no due date"
    text = "  " * depth + MARK[task["status"]] + " " + str(task["id"]) + " " + task["description"]
    text += " (" + due + ")"
    return text + " !" if task["high"] else text


def to_print(tasks: List[dict], hidden: Set[int]) -> List[dict]:
    """The tasks that print, sorted, with only the first of each duplicate."""
    open_tasks = [t for t in tasks if t["status"] != "completed" and t["id"] not in hidden]
    seen, kept = set(), []
    for task in sorted(open_tasks, key=order_key):
        pair = (task["description"], task["due"])
        if pair not in seen:  # the earlier one wins
            seen.add(pair)
            kept.append(task)
    return kept


def nested(kept: List[dict]) -> List[str]:
    """Each task, then its printed subtasks in order, at any depth."""
    printed = {task["id"] for task in kept}
    children = defaultdict(list)
    roots = []
    for task in kept:  # kept is sorted, so every child list is too
        if task["parent"] in printed:
            children[task["parent"]].append(task)
        else:
            roots.append(task)  # no parent, or its parent does not print
    out = []
    stack = [(task, 0) for task in reversed(roots)]
    while stack:
        task, depth = stack.pop()
        out.append(line(task, depth))
        stack.extend((child, depth + 1) for child in reversed(children[task["id"]]))
    return out


def assigned_subtrees(tasks: List[dict]) -> Set[int]:
    """Ids of assigned tasks and everything below them, through any status."""
    children = defaultdict(list)
    for task in tasks:
        children[task["parent"]].append(task["id"])
    hidden = set()
    stack = [task["id"] for task in tasks if task["assignee"]]
    while stack:
        task_id = stack.pop()
        if task_id not in hidden:
            hidden.add(task_id)
            stack.extend(children[task_id])
    return hidden


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def printTasks(self, tasks: List[dict]) -> List[str]:
        return [line(task, 0) for task in to_print([clean(t) for t in tasks], set())]

    # ---- level 2 ----------------------------------------------------------
    def printTaskTree(self, tasks: List[dict]) -> List[str]:
        return nested(to_print([clean(t) for t in tasks], set()))

    # ---- level 3 ----------------------------------------------------------
    def printUnassigned(self, tasks: List[dict]) -> List[str]:
        cleaned = [clean(t) for t in tasks]
        return nested(to_print(cleaned, assigned_subtrees(cleaned)))
