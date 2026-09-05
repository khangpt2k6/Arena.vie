"""Record the real method calls a command script makes, and what they return.

The judged output is whatever the runner chose to print, which hides the actual
API. A line like `keys a,b` never says that `keys()` returned a list. This wraps
every method on every class in the reference solution, runs the script, and
reports call by call: what was invoked, with what arguments, and what came back.

Display data only. Nothing here touches judging.
"""

import io
import sys

MAX_REPR = 120


def show(value):
    """Repr, with float noise trimmed so the table stays readable."""
    if isinstance(value, float):
        rounded = round(value, 6)
        text = repr(int(rounded) if rounded == int(rounded) else rounded)
    elif isinstance(value, (list, tuple, set)) and any(
        isinstance(item, float) for item in value
    ):
        inner = ", ".join(show(item) for item in value)
        text = "[" + inner + "]" if isinstance(value, list) else "(" + inner + ")"
    else:
        text = repr(value)
    return text if len(text) <= MAX_REPR else text[: MAX_REPR - 3] + "..."


def _wrap(cls, name, function, log):
    def recorder(self, *args, **kwargs):
        result = function(self, *args, **kwargs)
        rendered = [show(a) for a in args]
        rendered += ["{}={}".format(k, show(v)) for k, v in kwargs.items()]
        log.append(
            {
                "target": cls.__name__,
                "method": "__init__" if name == "__init__" else name,
                "args": rendered,
                "returns": None if name == "__init__" or result is None else show(result),
            }
        )
        return result

    return recorder


def instrument(namespace, log):
    """Wrap public methods plus __init__ on every class the solution defines."""
    for value in list(namespace.values()):
        if not isinstance(value, type):
            continue
        for name, member in list(vars(value).items()):
            if not callable(member) or isinstance(member, (staticmethod, classmethod)):
                continue
            if name.startswith("_") and name != "__init__":
                continue
            try:
                setattr(value, name, _wrap(value, name, member, log))
            except (AttributeError, TypeError):
                continue


def run(reference, runner, script):
    """Returns (judged output lines, call log)."""
    judged = io.StringIO()
    log = []

    def emit(*parts, sep=" ", end="\n"):
        judged.write(sep.join(str(part) for part in parts) + end)

    namespace = {"__name__": "solution"}
    saved = sys.stdout
    sys.stdout = io.StringIO()
    try:
        exec(compile(reference, "<solution>", "exec"), namespace)
        instrument(namespace, log)
        namespace["TEST_INPUT"] = script
        namespace["emit"] = emit
        exec(compile(runner, "<runner>", "exec"), namespace)
    finally:
        sys.stdout = saved
    return judged.getvalue().splitlines(), log
