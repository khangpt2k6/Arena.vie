# A tiny document query engine. findKey is a depth-first search in document
# order, getPath walks a dotted path one segment at a time, and find tests
# each document against a filter: every field condition must hold, each
# operator is one small predicate, and $and / $or / $nor recurse.

MISSING = object()  # "no such field", which is not the same as any value


def search(value, key):
    """The first value stored under key, depth first, fields in order."""
    if isinstance(value, dict):
        for name, inner in value.items():
            if name == key:
                return inner
            found = search(inner, key)
            if found is not MISSING:
                return found
    elif isinstance(value, list):
        for inner in value:
            found = search(inner, key)
            if found is not MISSING:
                return found
    return MISSING


def walk(document, path):
    current = document
    for part in path.split("."):
        if isinstance(current, dict) and part in current:
            current = current[part]
        elif isinstance(current, list) and part.isdigit() and int(part) < len(current):
            current = current[int(part)]
        else:
            return MISSING
    return current


def is_number(value):
    # bool is a subclass of int in Python, but true is not 1 here.
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def same(a, b):
    """JSON equality: same type, same value. Objects ignore key order."""
    if is_number(a) and is_number(b):
        return a == b
    kind = type(a)
    if kind is not type(b):
        return False
    if kind is list:
        return len(a) == len(b) and all(same(x, y) for x, y in zip(a, b))
    if kind is dict:
        return a.keys() == b.keys() and all(same(a[k], b[k]) for k in a)
    return a == b


def ordered(a, b):
    """Only two numbers or two strings can be compared with $gt and friends."""
    return (is_number(a) and is_number(b)) or (isinstance(a, str) and isinstance(b, str))


TESTS = {
    "$eq": same,
    "$gt": lambda v, arg: ordered(v, arg) and v > arg,
    "$gte": lambda v, arg: ordered(v, arg) and v >= arg,
    "$lt": lambda v, arg: ordered(v, arg) and v < arg,
    "$lte": lambda v, arg: ordered(v, arg) and v <= arg,
    "$in": lambda v, arg: any(same(v, item) for item in arg),
}


def is_operators(condition):
    return isinstance(condition, dict) and len(condition) > 0 and all(k.startswith("$") for k in condition)


def apply(value, op, arg):
    if op == "$exists":
        return (value is not MISSING) == arg
    if op == "$ne":
        return not apply(value, "$eq", arg)
    if op == "$nin":
        return not apply(value, "$in", arg)
    if op == "$not":
        return not holds(value, arg)
    if value is MISSING:
        return False
    test = TESTS[op]
    if test(value, arg):
        return True
    # Level 4: an array matches when any one of its elements does.
    return isinstance(value, list) and any(test(item, arg) for item in value)


def holds(value, condition):
    if is_operators(condition):
        return all(apply(value, op, arg) for op, arg in condition.items())
    return apply(value, "$eq", condition)  # a plain value means equality


def matches(document, query):
    for key, condition in query.items():
        if key == "$and":
            ok = all(matches(document, part) for part in condition)
        elif key == "$or":
            ok = any(matches(document, part) for part in condition)
        elif key == "$nor":
            ok = not any(matches(document, part) for part in condition)
        else:
            ok = holds(walk(document, key), condition)
        if not ok:
            return False
    return True


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def findKey(self, document: dict, key: str) -> Any:
        found = search(document, key)
        return None if found is MISSING else found

    # ---- level 2 ----------------------------------------------------------
    def getPath(self, document: dict, path: str) -> Any:
        found = walk(document, path)
        return None if found is MISSING else found

    # ---- level 3 ----------------------------------------------------------
    def find(self, documents: List[dict], query: dict) -> List[int]:
        return [i for i, document in enumerate(documents) if matches(document, query)]

    # ---- level 4 ----------------------------------------------------------
    # find() above already handles $and, $or, $nor, $not and arrays.
