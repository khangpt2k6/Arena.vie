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
import types

MAX_REPR = 120

# The "class" a module level function is logged under.
MODULE = ""


def show(value):
    """Repr, with float noise trimmed and objects named rather than addressed."""
    if isinstance(value, float):
        rounded = round(value, 6)
        text = repr(int(rounded) if rounded == int(rounded) else rounded)
    elif isinstance(value, (str, bytes, int, bool, type(None))):
        text = repr(value)
    elif isinstance(value, (list, tuple, set, frozenset, dict)):
        text = _container(value)
    elif isinstance(value, types.FunctionType):
        # A judge supplied builder is passed as a lambda, and the default repr
        # of one is a memory address. Nothing about it is worth showing.
        text = "<function>"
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


def returns_value(function):
    """Whether the signature promises a value, so a `None` result is an answer.

    `-> int | None` returning `None` is the failure answer half the statements
    are built around, and a log that drops it shows a bare call that reads like
    a void one. An unannotated method is treated as void, which is the older
    behaviour and the safe way round: an arrow that says nothing is worse than
    no arrow.
    """
    annotation = function.returns
    if annotation is None:
        return False
    if isinstance(annotation, ast.Constant) and annotation.value is None:
        return False
    return True


def contract(starter_source):
    """(class, method) -> whether that method returns a value, per the starter.

    A method the starter declares on a base class counts for every subclass
    the starter derives from it. `Directory(Node)` is handed `size` through
    `Node`, and a solver overrides it there, so a log that only wrapped what
    each class declares in its own body missed every call into a composite.
    """
    tree = ast.parse(starter_source)
    declared = {}
    bases = {}
    for node in ast.walk(tree):
        if not isinstance(node, ast.ClassDef):
            continue
        own = {}
        for item in node.body:
            if isinstance(item, (ast.FunctionDef, ast.AsyncFunctionDef)):
                if item.name.startswith("_") and item.name != "__init__":
                    continue
                own[item.name] = returns_value(item)
        declared[node.name] = own
        bases[node.name] = [
            base.id for base in node.bases if isinstance(base, ast.Name)
        ]

    def inherited(name, seen):
        """Every method visible on `name`, its own declarations winning."""
        if name in seen:
            return {}
        seen.add(name)
        merged = {}
        for base in bases.get(name, []):
            merged.update(inherited(base, seen))
        merged.update(declared.get(name, {}))
        return merged

    pairs = {}
    for name in declared:
        for method, valued in inherited(name, set()).items():
            # A constructor is only ever the class's own.
            if method == "__init__" and method not in declared[name]:
                continue
            pairs[(name, method)] = valued

    # A module level entry point is part of the same contract. `default_factory`
    # is how the factory problem is meant to be built, so it belongs in the log
    # next to the methods.
    for node in tree.body:
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            if not node.name.startswith("_"):
                pairs[(MODULE, node.name)] = returns_value(node)
    return pairs


class _Depth:
    value = 0


def _wrap(cls_name, name, function, log, depth, valued):
    def recorder(self, *args, **kwargs):
        depth.value += 1
        try:
            result = function(self, *args, **kwargs)
        finally:
            depth.value -= 1
        if depth.value == 0:
            rendered = [show(a) for a in args]
            rendered += ["{}={}".format(k, show(v)) for k, v in kwargs.items()]
            if name == "__init__" or (result is None and not valued):
                returns = None
            else:
                returns = show(result)
            log.append(
                {
                    "target": cls_name,
                    "method": name,
                    "args": rendered,
                    "returns": returns,
                }
            )
        return result

    return recorder


def _wrap_plain(target, name, function, log, depth, valued):
    """A classmethod or a module level function: no instance goes in front.

    `DateRange.merge_all` and `default_factory` are as much part of the API as
    any instance method, so leaving them out of the log left a required method
    with nowhere to be seen.
    """

    def recorder(*args, **kwargs):
        depth.value += 1
        try:
            result = function(*args, **kwargs)
        finally:
            depth.value -= 1
        if depth.value == 0:
            rendered = [show(a) for a in args]
            rendered += ["{}={}".format(k, show(v)) for k, v in kwargs.items()]
            log.append(
                {
                    "target": target,
                    "method": name,
                    "args": rendered,
                    "returns": None if result is None and not valued else show(result),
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
    for key, value in list(namespace.items()):
        if (MODULE, key) in pairs and isinstance(value, types.FunctionType):
            namespace[key] = _wrap_plain(
                MODULE, key, value, log, depth, pairs[(MODULE, key)]
            )

    for value in list(namespace.values()):
        if not isinstance(value, type):
            continue
        for name, member in list(vars(value).items()):
            if (value.__name__, name) not in pairs:
                continue
            valued = pairs[(value.__name__, name)]
            try:
                if isinstance(member, property) and member.fget is not None:
                    setattr(value, name, _wrap_property(value.__name__, name, member, log, depth))
                    continue
                if isinstance(member, (staticmethod, classmethod)):
                    inner = member.__func__
                    if isinstance(member, classmethod):
                        # Bound to the class here, so the implicit first
                        # argument never shows up in the log as an argument.
                        call = _wrap_plain(
                            value.__name__, name, inner.__get__(value), log, depth, valued
                        )
                        setattr(
                            value,
                            name,
                            classmethod(lambda cls, *a, _call=call, **k: _call(*a, **k)),
                        )
                    else:
                        setattr(
                            value,
                            name,
                            staticmethod(
                                _wrap_plain(value.__name__, name, inner, log, depth, valued)
                            ),
                        )
                    continue
                if not callable(member):
                    continue
                setattr(value, name, _wrap(value.__name__, name, member, log, depth, valued))
            except (AttributeError, TypeError):
                continue


def run(reference, runner, script, starter_source, later_source=None):
    """Returns (judged output lines, call log).

    `later_source` is for a problem whose starter only shows the first part,
    such as a two part classic problem: Part 2 adds methods in its statement,
    not in the starter. Its public methods join the contract where the starter
    has no say, so a Part 2 call shows up in the log like any other. Helper
    classes come along too, but their calls are nested inside an API call and
    only outermost calls are logged.
    """
    judged = io.StringIO()
    log = []
    depth = _Depth()
    pairs = contract(starter_source)
    if later_source:
        for pair, valued in contract(later_source).items():
            pairs.setdefault(pair, valued)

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
