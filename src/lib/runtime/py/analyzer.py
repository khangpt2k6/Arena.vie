"""Static OOP design review for a Python submission.

Everything here is heuristic. The goal is to start a conversation about a
design, not to hand out an authoritative grade.
"""

import ast
import json

GOD_CLASS_METHODS = 12
GOD_CLASS_LINES = 150
LONG_METHOD_LINES = 40
MAX_PARAMS = 5
MAX_NESTING = 4
MAX_ATTRIBUTES = 10
MAX_INHERITANCE_DEPTH = 3
TYPE_CHECK_BRANCHES = 3

SEVERITY_WEIGHT = {"high": 14, "medium": 7, "low": 3}
SEVERITY_ORDER = {"high": 0, "medium": 1, "low": 2}

NESTING_NODES = (ast.If, ast.For, ast.While, ast.With, ast.Try)
FUNCTION_NODES = (ast.FunctionDef, ast.AsyncFunctionDef)


def _node_lines(node):
    end = getattr(node, "end_lineno", None)
    if end is None:
        return 1
    return max(1, end - node.lineno + 1)


def _nesting_depth(node, depth=0):
    best = depth
    for child in ast.iter_child_nodes(node):
        child_depth = depth + 1 if isinstance(child, NESTING_NODES) else depth
        best = max(best, _nesting_depth(child, child_depth))
    return best


def _self_attributes(class_node):
    names = set()
    for node in ast.walk(class_node):
        if isinstance(node, ast.Attribute) and isinstance(node.value, ast.Name):
            if node.value.id == "self" and isinstance(node.ctx, ast.Store):
                names.add(node.attr)
    return names


def _is_accessor(func_node):
    """A property getter or setter is surface, but it is not behaviour.

    Counting them toward a method budget punishes the very thing a value
    object is supposed to look like: a handful of small named readings.
    """
    for decorator in func_node.decorator_list:
        if isinstance(decorator, ast.Name) and decorator.id in (
            "property",
            "cached_property",
            "staticmethod",
            "classmethod",
        ):
            return True
        if isinstance(decorator, ast.Attribute) and decorator.attr in ("setter", "getter", "deleter"):
            return True
    return False


def _base_names(class_node):
    names = []
    for base in class_node.bases:
        if isinstance(base, ast.Name):
            names.append(base.id)
        elif isinstance(base, ast.Attribute):
            names.append(base.attr)
    return names


def _mentions_type_check(test):
    for node in ast.walk(test):
        if isinstance(node, ast.Call) and isinstance(node.func, ast.Name):
            if node.func.id in ("isinstance", "type"):
                return True
    return False


def _is_guard(branch):
    """A guard rejects a value and leaves. Dispatch picks behaviour by type.

    `if not isinstance(x, int): raise` is validation, and validation is how a
    constructor refuses a state that should never exist. Counting it as a type
    switch punishes exactly the habit the invariants problems teach. The tell
    is the negation: a guard asks "is this not what I need", dispatch asks
    "which of these is it".
    """
    for node in ast.walk(branch.test):
        if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.Not):
            if _mentions_type_check(node.operand):
                return True
    return all(isinstance(stmt, ast.Raise) for stmt in branch.body)


def _count_type_checks(func_node):
    """Type tests that choose behaviour, not the ones that reject input."""
    count = 0
    for node in ast.walk(func_node):
        if not isinstance(node, ast.If) or not _mentions_type_check(node.test):
            continue
        if _is_guard(node):
            continue
        for inner in ast.walk(node.test):
            if isinstance(inner, ast.Call) and isinstance(inner.func, ast.Name):
                if inner.func.id in ("isinstance", "type"):
                    count += 1
    return count


def _has_mutable_default(func_node):
    defaults = list(func_node.args.defaults)
    defaults += [d for d in func_node.args.kw_defaults if d is not None]
    for default in defaults:
        if isinstance(default, (ast.List, ast.Dict, ast.Set)):
            return True
        if isinstance(default, ast.Call) and isinstance(default.func, ast.Name):
            if default.func.id in ("list", "dict", "set"):
                return True
    return False


def _effective_lines(source):
    total = 0
    for raw in source.splitlines():
        line = raw.strip()
        if line and not line.startswith("#"):
            total += 1
    return total


def _inheritance_depth(name, parents, seen=None):
    seen = set() if seen is None else seen
    if name in seen or name not in parents:
        return 0
    seen = seen | {name}
    bases = parents.get(name) or []
    known = [b for b in bases if b in parents]
    if not known:
        return 1 if bases else 0
    return 1 + max(_inheritance_depth(b, parents, seen) for b in known)


def _add(issues, severity, rule, title, detail, line):
    issues.append(
        {
            "severity": severity,
            "rule": rule,
            "title": title,
            "detail": detail,
            "line": line,
        }
    )


def _review_method(issues, class_name, method):
    method_lines = _node_lines(method)
    label = "{}.{}".format(class_name, method.name) if class_name else method.name

    if method_lines > LONG_METHOD_LINES:
        _add(
            issues,
            "medium",
            "long-method",
            "{} runs {} lines".format(label, method_lines),
            "Split it into smaller methods whose names state their intent.",
            method.lineno,
        )

    params = [a.arg for a in method.args.args if a.arg not in ("self", "cls")]
    params += [a.arg for a in method.args.kwonlyargs]
    if len(params) > MAX_PARAMS:
        _add(
            issues,
            "medium",
            "too-many-params",
            "{} takes {} parameters".format(label, len(params)),
            "Bundle the parameters that travel together into one object.",
            method.lineno,
        )

    depth = _nesting_depth(method)
    if depth > MAX_NESTING:
        _add(
            issues,
            "medium",
            "deep-nesting",
            "{} nests {} levels deep".format(label, depth),
            "Return early or extract a method to flatten the control flow.",
            method.lineno,
        )

    if _count_type_checks(method) >= TYPE_CHECK_BRANCHES:
        _add(
            issues,
            "high",
            "type-switch",
            "{} branches on runtime type".format(label),
            "This is where polymorphism replaces a chain of isinstance checks.",
            method.lineno,
        )

    if _has_mutable_default(method):
        _add(
            issues,
            "high",
            "mutable-default",
            "{} has a mutable default argument".format(label),
            "A default list or dict is shared by every call. Use None instead.",
            method.lineno,
        )


def _review_class(issues, node):
    methods = [m for m in node.body if isinstance(m, FUNCTION_NODES)]
    real_methods = [m for m in methods if m.name not in ("__init__", "__repr__")]
    attributes = sorted(_self_attributes(node))
    private_attributes = [a for a in attributes if a.startswith("_")]
    lines = _node_lines(node)

    # What makes a class hard to live with is how much it asks the outside to
    # know, and how long it is. Dunders, property accessors and named private
    # helpers are none of that: a value object with ten small operations and a
    # class that split its work into private steps are both good designs.
    surface = [
        m for m in methods
        if not m.name.startswith("_") and not _is_accessor(m)
    ]
    if len(surface) > GOD_CLASS_METHODS or lines > GOD_CLASS_LINES:
        _add(
            issues,
            "high",
            "god-class",
            "Class {} is doing too much".format(node.name),
            "{} public methods across {} lines. Split a responsibility into its own class.".format(
                len(surface), lines
            ),
            node.lineno,
        )

    if len(attributes) > MAX_ATTRIBUTES:
        _add(
            issues,
            "medium",
            "too-many-attributes",
            "Class {} holds {} attributes".format(node.name, len(attributes)),
            "Group the related ones into a value object.",
            node.lineno,
        )

    # The smell is a class that has behaviour and yet leaves every field
    # reachable, so callers reach in instead of asking it to do the work.
    #
    # It is not a record with no methods, whose fields are its whole purpose,
    # and it is not a class with one or two fields that a problem statement
    # names as part of its contract. Both of those were the bulk of what this
    # rule used to flag, and in several problems the underscore it asked for
    # would have broken the tests.
    if len(attributes) >= 3 and real_methods and not private_attributes:
        _add(
            issues,
            "low",
            "encapsulation",
            "Class {} exposes all of its state".format(node.name),
            "It has behaviour of its own, so prefix the fields only it should touch with an underscore.",
            node.lineno,
        )

    for method in methods:
        _review_method(issues, node.name, method)

    return {
        "name": node.name,
        "line": node.lineno,
        "bases": _base_names(node),
        "lines": lines,
        "methods": [m.name for m in methods],
        "publicMethods": [m.name for m in methods if not m.name.startswith("_")],
        "attributes": attributes,
        "privateAttributes": private_attributes,
        "hasDocstring": ast.get_docstring(node) is not None,
        "isRecord": bool(attributes) and not real_methods,
    }


def analyze(source, functional=False):
    """The design review as JSON.

    `functional` is for a problem that asks for plain functions, the way the
    interview does. There a module with no class is the answer rather than a
    smell, so the class rules that assume one are skipped, and every module
    level function is held to the same method rules a class method is.
    """
    try:
        tree = ast.parse(source)
    except SyntaxError as exc:
        return json.dumps(
            {
                "ok": False,
                "error": "Syntax error on line {}: {}".format(exc.lineno or 0, exc.msg),
            }
        )

    class_nodes = [n for n in ast.walk(tree) if isinstance(n, ast.ClassDef)]
    module_functions = [n for n in tree.body if isinstance(n, FUNCTION_NODES)]

    issues = []
    classes = []
    parents = {}

    for node in class_nodes:
        parents[node.name] = _base_names(node)
        classes.append(_review_class(issues, node))

    for name in list(parents):
        depth = _inheritance_depth(name, parents)
        if depth > MAX_INHERITANCE_DEPTH:
            _add(
                issues,
                "medium",
                "deep-inheritance",
                "Inheritance runs {} levels deep starting at {}".format(depth, name),
                "Prefer composition over a longer inheritance chain.",
                1,
            )

    for node in ast.walk(tree):
        if isinstance(node, ast.Global):
            _add(
                issues,
                "high",
                "global-state",
                "The global keyword is used",
                "Global state breaks encapsulation. Keep state inside the instance.",
                node.lineno,
            )
            break

    if functional:
        for node in module_functions:
            _review_method(issues, None, node)

    if not class_nodes and not functional:
        _add(
            issues,
            "high",
            "no-class",
            "This problem grades object oriented design",
            "There is no class here yet. Model the domain with objects first.",
            1,
        )

    # A record next to classes that do the work is the record idiom, and half
    # these problems hand the solver one in the starter. The failure worth
    # naming is a module where *nothing* has behaviour: the data got modelled
    # and the logic ended up loose in functions.
    if classes and all(c["isRecord"] for c in classes):
        _add(
            issues,
            "medium",
            "anemic-class",
            "Every class here only holds data",
            "The logic that works on this data belongs in the classes that hold it.",
            classes[0]["line"],
        )

    if class_nodes and len(module_functions) > 3 and not functional:
        _add(
            issues,
            "low",
            "loose-functions",
            "{} loose functions at module level".format(len(module_functions)),
            "These most likely belong to one of your classes.",
            module_functions[0].lineno,
        )

    seen = set()
    unique = []
    for issue in issues:
        key = (issue["rule"], issue["title"])
        if key not in seen:
            seen.add(key)
            unique.append(issue)

    penalty = sum(SEVERITY_WEIGHT[i["severity"]] for i in unique)
    score = max(0, min(100, 100 - penalty))
    total_methods = sum(len(c["methods"]) for c in classes)
    depths = [_inheritance_depth(n, parents) for n in parents] or [0]

    return json.dumps(
        {
            "ok": True,
            "score": score,
            "metrics": {
                "classes": len(classes),
                "methods": total_methods,
                "moduleFunctions": len(module_functions),
                "effectiveLines": _effective_lines(source),
                "maxInheritanceDepth": max(depths),
                "averageMethodsPerClass": (
                    round(total_methods / len(classes), 1) if classes else 0
                ),
            },
            "classes": classes,
            "issues": sorted(
                unique, key=lambda i: (SEVERITY_ORDER[i["severity"]], i["line"])
            ),
        }
    )


def _qualified_functions(tree):
    """Every function in the module, keyed by the name a bug report would use.

    Methods come back as `Class.method` and module level functions bare, which
    is the spelling a solver writes into BUGS.
    """
    found = {}
    for node in tree.body:
        if isinstance(node, FUNCTION_NODES):
            found[node.name] = node
        elif isinstance(node, ast.ClassDef):
            for item in node.body:
                if isinstance(item, FUNCTION_NODES):
                    found["{}.{}".format(node.name, item.name)] = item
    return found


def _body_shape(node):
    """The body with positions and formatting dropped.

    ast.dump omits line numbers unless asked for them, so reindenting or adding
    a blank line does not read as a change. Renaming a local does, which is
    correct: that is an edit to the function.
    """
    return ast.dump(ast.Module(body=node.body, type_ignores=[]), annotate_fields=False)


def _class_names(tree):
    return {node.name for node in tree.body if isinstance(node, ast.ClassDef)}


def review_fix(starter_source, submission_source):
    """Report how surgical a debug fix was.

    A debug problem hands over a working design with bugs planted in it, so the
    design score says more about the problem author than about the solver. This
    is the number that is actually about the solver: how much of the file they
    had to touch to fix what was wrong with it.
    """
    try:
        before_tree = ast.parse(starter_source)
        after_tree = ast.parse(submission_source)
    except SyntaxError as exc:
        return json.dumps(
            {
                "ok": False,
                "error": "Syntax error on line {}: {}".format(exc.lineno or 0, exc.msg),
            }
        )

    before = _qualified_functions(before_tree)
    after = _qualified_functions(after_tree)

    touched = sorted(
        name
        for name in set(before) & set(after)
        if _body_shape(before[name]) != _body_shape(after[name])
    )
    added = sorted(set(after) - set(before))
    removed = sorted(set(before) - set(after))

    # Either half of this is a rewrite. Keeping the class names and gutting the
    # bodies is the version that would otherwise slip through, and so is
    # keeping the class names and replacing every method with new ones: a
    # starter function that no longer exists differs at least as much as one
    # whose body changed, so removals count toward the total same as touches.
    classes_changed = _class_names(before_tree) != _class_names(after_tree)
    most_of_it = len(before) > 0 and (len(touched) + len(removed)) * 2 > len(before)

    return json.dumps(
        {
            "ok": True,
            "touched": touched,
            "added": added,
            "removed": removed,
            "rewritten": classes_changed or most_of_it,
        }
    )
