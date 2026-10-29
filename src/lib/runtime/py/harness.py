"""Sandbox driver that executes a submission and its problem runner.

Two output channels are kept apart on purpose. Only what the problem runner
passes to `emit` is judged. Anything the submission prints goes to a separate
debug buffer, so `print` is a real debugging tool here rather than a way to
corrupt your own answer.
"""

import builtins
import collections
import functools
import importlib.util
import io
import json
import os
import sys
import traceback

SOLUTION_FILE = "<solution>"
RUNNER_FILE = "<runner>"
DEBUG_LIMIT = 20000

sys.setrecursionlimit(3000)

_BUILTINS = vars(builtins)
# The __name__ each run gives the solver's file, so their classes carry it.
_SOLVER_MODULES = ("solution", "__main__")
# Markers for _plan. _UNSEEN is a type with no plan worked out yet.
_EMPTY, _ITEMS, _UNSEEN = object(), object(), object()


def _is_frame_line(part):
    return part.lstrip().startswith("File \"")


RUNNER_ONLY_NOTE = (
    "This traceback is the judge, not your code. Check what this command's "
    "method returns." + chr(10) * 2
)


def _format_error(exc):
    parts = traceback.format_exception(type(exc), exc, exc.__traceback__)
    kept = []
    in_solution = False
    in_runner = False
    for part in parts:
        if part.startswith("Traceback"):
            kept.append(part)
        elif _is_frame_line(part):
            if SOLUTION_FILE in part:
                in_solution = True
                kept.append(part)
            elif RUNNER_FILE in part:
                in_runner = True
                kept.append(part)
        else:
            kept.append(part)
    text = "".join(kept)
    if not text.strip():
        return "".join(parts)
    # No frame in the submission means the value handed back was the problem.
    if in_runner and not in_solution:
        return RUNNER_ONLY_NOTE + text
    return text


PRELUDE_MARK = "# @@prelude: "


def _prelude_of(runner_code):
    """The setup line a generated LeetCode runner asks for, or "".

    It runs in the solver's namespace before the solver's file, so a file
    written the LeetCode way can use List or deque without importing them,
    and its line numbers stay its own. See src/problems/leetcode.ts.
    """
    if runner_code.startswith(PRELUDE_MARK):
        return runner_code.split(chr(10), 1)[0][len(PRELUDE_MARK):]
    return ""


def _frame_values(exc):
    """Every local still held by the traceback's frames, then the frames let go.

    A run that raised keeps its frames alive through the traceback, and their
    locals with them, so those are roots for _release too. Clearing a frame
    that is still running raises, which clear_frames already ignores.
    """
    values = []
    tb = exc.__traceback__
    while tb is not None:
        try:
            values.extend(tb.tb_frame.f_locals.values())
        except Exception:  # noqa: BLE001 - a frame that cannot be read is left alone
            pass
        tb = tb.tb_next
    traceback.clear_frames(exc.__traceback__)
    return values


def _plan(kind):
    """How to take apart an instance of `kind`, worked out once per type.

    _EMPTY for a plain container, _ITEMS for a tuple, (has a __dict__, slot
    names) for a class the solver wrote, and None for everything else:
    modules, functions, classes and the rest of the standard library are
    left whole.
    """
    if issubclass(kind, (list, dict, set, collections.deque)):
        return _EMPTY
    if issubclass(kind, (tuple, frozenset)):
        return _ITEMS
    if issubclass(kind, type) or getattr(kind, "__module__", None) not in _SOLVER_MODULES:
        return None
    slots = []
    for klass in kind.__mro__:
        names = klass.__dict__.get("__slots__", ())
        for name in (names,) if isinstance(names, str) else names:
            if name not in ("__dict__", "__weakref__"):
                slots.append(name)
    return kind.__dictoffset__ != 0, tuple(slots)


def _release(roots):
    """Take apart what a run built, one object at a time, before it is freed.

    CPython frees a chain of objects recursively: the list frees its head, the
    head frees the next node, and so on down. Pyodide runs that recursion on
    the browser's stack, which a 30,000 node linked list overflows, and the
    runtime dies with "Maximum call stack size exceeded" after the answer was
    already right. Here each object is emptied while the worklist still holds
    its children, so when it goes it has nothing left to free.

    An emptied object holds nothing, so meeting it again through a cycle or a
    second reference adds nothing to the list, and the walk ends without
    remembering what it has seen.
    """
    todo = list(roots)
    plans = {}
    while todo:
        obj = todo.pop()
        kind = type(obj)
        plan = plans.get(kind, _UNSEEN)
        if plan is _UNSEEN:
            plan = plans[kind] = _plan(kind)
        if plan is None or obj is _BUILTINS:
            continue
        try:
            if plan is _ITEMS:
                todo.extend(obj)
            elif plan is _EMPTY:
                if isinstance(obj, dict):
                    todo.extend(obj.keys())
                    todo.extend(obj.values())
                else:
                    todo.extend(obj)
                obj.clear()
            else:
                has_dict, slots = plan
                if has_dict:
                    state = object.__getattribute__(obj, "__dict__")
                    todo.extend(state.values())
                    state.clear()
                for name in slots:
                    try:
                        todo.append(object.__getattribute__(obj, name))
                        object.__delattr__(obj, name)
                    except AttributeError:
                        pass
        except Exception:  # noqa: BLE001 - a solver's odd class is left to the normal free
            pass


def _python_lru_wrapper():
    """CPython's own Python version of the lru_cache wrapper.

    functools writes it in Python and then swaps in the C one from
    _functools. A second copy of functools, loaded while _functools is
    hidden, keeps the Python one.
    """
    saved = sys.modules.get("_functools")
    sys.modules["_functools"] = None
    try:
        spec = importlib.util.find_spec("functools")
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
    finally:
        if saved is None:
            sys.modules.pop("_functools", None)
        else:
            sys.modules["_functools"] = saved
    return module._lru_cache_wrapper


_C_LRU_WRAPPER = functools._lru_cache_wrapper
_PY_LRU_WRAPPER = _python_lru_wrapper()
_MISS, _KWD_MARK = object(), object()


def _unbounded_cache(user_function, cache_info_type):
    """@cache and @lru_cache(None) as a plain Python function.

    Kept lean on purpose, since a memoized DP calls it millions of times: it
    runs about 1.5x the C wrapper, where CPython's general Python version runs
    about 4x.
    """
    cache = {}
    lookup = cache.get
    stats = [0, 0]

    def wrapper(*args, **kwds):
        key = args + (_KWD_MARK,) + tuple(kwds.items()) if kwds else args
        result = lookup(key, _MISS)
        if result is not _MISS:
            stats[0] += 1
            return result
        stats[1] += 1
        result = user_function(*args, **kwds)
        cache[key] = result
        return result

    def cache_info():
        return cache_info_type(stats[0], stats[1], None, len(cache))

    def cache_clear():
        cache.clear()
        stats[0] = stats[1] = 0

    wrapper.cache_info = cache_info
    wrapper.cache_clear = cache_clear
    return wrapper


def _deep_lru_wrapper(user_function, maxsize, typed, cache_info_type):
    """The lru_cache wrapper a solver's code gets, one that recursion can go deep through.

    The C wrapper calls the function from C, so every level of a memoized
    recursion uses the browser's stack, and Pyodide dies with "Maximum call
    stack size exceeded" under 1,000 levels, whatever sys.setrecursionlimit
    says. A Python wrapper keeps each level a Python frame, which CPython
    keeps off that stack, so @cache goes 100,000 levels deep like plain
    recursion does.
    """
    if maxsize is None and not typed:
        return _unbounded_cache(user_function, cache_info_type)
    return _PY_LRU_WRAPPER(user_function, maxsize, typed, cache_info_type)


def _clip(text):
    if len(text) <= DEBUG_LIMIT:
        return text
    return text[:DEBUG_LIMIT] + "\n... debug output truncated"


def oop_arena_run(user_code, runner_code, test_input):
    judged = io.StringIO()
    debug = io.StringIO()

    def emit(*parts, sep=" ", end="\n"):
        """The judged channel. Only the problem runner calls this."""
        judged.write(sep.join(str(part) for part in parts) + end)

    namespace = {"__name__": "solution", "__builtins__": __builtins__}
    saved_out, saved_err = sys.stdout, sys.stderr
    sys.stdout = debug
    sys.stderr = debug
    ok = True
    error = ""
    leftovers = []
    try:
        prelude = _prelude_of(runner_code)
        if prelude:
            exec(compile(prelude, "<prelude>", "exec"), namespace)
        functools._lru_cache_wrapper = _deep_lru_wrapper
        exec(compile(user_code, SOLUTION_FILE, "exec"), namespace)
        namespace["TEST_INPUT"] = test_input
        namespace["emit"] = emit
        exec(compile(runner_code, RUNNER_FILE, "exec"), namespace)
    except BaseException as exc:  # noqa: BLE001 - report everything to the user
        ok = False
        error = _format_error(exc)
        leftovers = _frame_values(exc)
    finally:
        functools._lru_cache_wrapper = _C_LRU_WRAPPER
        sys.stdout = saved_out
        sys.stderr = saved_err
        namespace.pop("__builtins__", None)
        _release(leftovers + list(namespace.values()))
        namespace.clear()

    return json.dumps(
        {
            "ok": ok,
            "stdout": judged.getvalue(),
            "debug": _clip(debug.getvalue()),
            "stderr": error,
        }
    )


OUTPUT_PATH = "/tmp/oop_arena_output.txt"


def oop_arena_run_io(user_code, stdin_text, output_file=False):
    """Run a file the way an online judge does: stdin in, stdout compared.

    The built in problems drive the solver's classes from a runner and judge
    only what that runner passes to emit. A problem written inside a room has
    no runner: the candidate reads input() and prints an answer. So here
    stdout is the judged channel, and stderr is kept apart so a traceback
    never gets compared against the expected output.

    __name__ is "__main__" on purpose, because the shape everybody writes is

        if __name__ == '__main__':
            n = int(input())

    With output_file the answer is what the program writes to the file named
    by the OUTPUT_PATH environment variable, the way a HackerRank template
    does, and print goes to the debug buffer, as HackerRank shows it.
    """
    judged = io.StringIO()
    debug = io.StringIO()

    if output_file:
        os.environ["OUTPUT_PATH"] = OUTPUT_PATH
        if os.path.exists(OUTPUT_PATH):
            os.remove(OUTPUT_PATH)

    saved_in, saved_out, saved_err = sys.stdin, sys.stdout, sys.stderr
    sys.stdin = io.StringIO(stdin_text)
    sys.stdout = debug if output_file else judged
    sys.stderr = debug

    namespace = {"__name__": "__main__", "__builtins__": __builtins__}
    ok = True
    error = ""
    leftovers = []
    try:
        functools._lru_cache_wrapper = _deep_lru_wrapper
        exec(compile(user_code, SOLUTION_FILE, "exec"), namespace)
    except BaseException as exc:  # noqa: BLE001 - report everything to the user
        ok = False
        error = _format_error(exc)
        leftovers = _frame_values(exc)
    finally:
        functools._lru_cache_wrapper = _C_LRU_WRAPPER
        sys.stdin, sys.stdout, sys.stderr = saved_in, saved_out, saved_err
        namespace.pop("__builtins__", None)
        _release(leftovers + list(namespace.values()))
        namespace.clear()
        if output_file and os.path.exists(OUTPUT_PATH):
            with open(OUTPUT_PATH, encoding="utf-8") as written:
                judged.write(written.read())
            os.remove(OUTPUT_PATH)

    return json.dumps(
        {
            "ok": ok,
            "stdout": judged.getvalue(),
            "debug": _clip(debug.getvalue()),
            "stderr": error,
        }
    )
