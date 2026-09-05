"""Record the real method calls a command script makes, and what they return.

The judged output is whatever the runner chose to print, which hides the actual
API. A line like `keys a,b` never says that `keys()` returned a list. This wraps
the methods named in the starter, runs the script, and reports call by call:
what was invoked, with what arguments, and what came back.

Two things keep the log honest. Only methods that appear in the starter are
wrapped, because that is the contract the solver is given. And only outermost
calls are logged, so a helper calling another public method does not show up
twice.

Display data only. Nothing here touches judging.
"""

import ast
import io
import sys

MAX_REPR = 120


def show(value):
    """Repr, with float noise trimmed and objects named rather than addressed."""
    if isinstance(value, float):
        rounded = round(value, 6)
        text = repr(int(rounded) if rounded == int(rounded) else rounded)
    elif isinstance(value, (str, bytes, int, bool, type(None))):
        text = repr(value)
    elif isinstance(value, (list, tuple, set, frozenset, dict)):
        text = _container(value)
    elif hasattr(value, "__class__") and type(value).__module__ == "solution":
        text = "<{}>".format(type(value).__name__)
    else:
        text = repr(value)
    return text if len(text) <= MAX_REPR else text[: MAX_REPR - 3] + "..."


def _container(value):
    if isinstance(value, dict):
        inner = ", ".join("{}: {}".format(show(k), show(v)) for k, v in value.items())
        return "{" + inner + "}"
    inner = ", ".join(show(item) for item in value)
    if isinstance(value, list):
        return "[" + inner + "]"
    if isinstance(value, tuple):
        return "(" + inner + ("," if len(value) == 1 else "") + ")"
    return "{" + inner + "}" if inner else "set()"


def contract(starter_source):
    """(class, method) pairs the starter hands to the solver."""
    tree = ast.parse(starter_source)
    pairs = set()
    for node in ast.walk(tree):
        if not isinstance(node, ast.ClassDef):
            continue
        for item in node.body:
            if isinstance(item, (ast.FunctionDef, ast.AsyncFunctionDef)):
                if item.name.startswith("_") and item.name != "__init__":
                    continue
                pairs.add((node.name, item.name))
    return pairs


class _Depth:
    value = 0


def _wrap(cls_name, name, function, log, depth):
    def recorder(self, *args, **kwargs):
        depth.value += 1
        try:
            result = function(self, *args, **kwargs)
        finally:
            depth.value -= 1
        if depth.value == 0:
            rendered = [show(a) for a in args]
            rendered += ["{}={}".format(k, show(v)) for k, v in kwargs.items()]
            log.append(
                {
                    "target": cls_name,
                    "method": name,
                    "args": rendered,
                    "returns": None if name == "__init__" or result is None else show(result),
                }
            )
        return result

    return recorder


def _wrap_property(cls_name, name, prop, log, depth):
    def getter(self):
        depth.value += 1
        try:
            result = prop.fget(self)
        finally:
            depth.value -= 1
        if depth.value == 0:
            log.append(
                {
                    "target": cls_name,
                    "method": name,
                    "args": [],
                    "property": True,
                    "returns": show(result),
                }
            )
        return result

    return property(getter, prop.fset, prop.fdel, prop.__doc__)


def instrument(namespace, pairs, log, depth):
    for value in list(namespace.values()):
        if not isinstance(value, type):
            continue
        for name, member in list(vars(value).items()):
            if (value.__name__, name) not in pairs:
                continue
            try:
                if isinstance(member, property) and member.fget is not None:
                    setattr(value, name, _wrap_property(value.__name__, name, member, log, depth))
                    continue
                if not callable(member) or isinstance(member, (staticmethod, classmethod)):
                    continue
                setattr(value, name, _wrap(value.__name__, name, member, log, depth))
            except (AttributeError, TypeError):
                continue


def run(reference, runner, script, starter_source):
    """Returns (judged output lines, call log)."""
    judged = io.StringIO()
    log = []
    depth = _Depth()
    pairs = contract(starter_source)

    def emit(*parts, sep=" ", end="\n"):
        judged.write(sep.join(str(part) for part in parts) + end)

    namespace = {"__name__": "solution"}
    saved = sys.stdout
    sys.stdout = io.StringIO()
    try:
        exec(compile(reference, "<solution>", "exec"), namespace)
        instrument(namespace, pairs, log, depth)
        namespace["TEST_INPUT"] = script
        namespace["emit"] = emit
        exec(compile(runner, "<runner>", "exec"), namespace)
    finally:
        sys.stdout = saved
    return judged.getvalue().splitlines(), log
