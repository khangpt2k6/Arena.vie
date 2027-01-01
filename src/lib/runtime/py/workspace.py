"""Runs a small multi file project the way a terminal would.

A codebase problem hands the solver a folder, not a class. Every command
writes the current files into a fresh temporary directory, runs there, and
removes it afterwards, so nothing one run imports or writes survives into the
next. The same module serves the terminal in the browser and the judge, which
is why it only uses the standard library and runs the same under CPython.

The test runner is a small pytest look alike rather than pytest itself. Real
pytest is a second download in the browser and behaves differently under
Pyodide. This one covers what the problems use: plain test functions and test
classes, bare assert with the values shown, pytest.raises, pytest.approx,
pytest.mark.parametrize, and the tmp_path and capsys fixtures. One thing it
has that pytest does not: --calls lists what the first failing test called,
with arguments and results.
"""

import ast
import contextlib
import difflib
import importlib
import importlib.util
import inspect
import io
import itertools
import json
import os
import re
import reprlib
import runpy
import shlex
import shutil
import sys
import tempfile
import time
import traceback
import types

WIDTH = 72
REPR_LIMIT = 240


# ---------------------------------------------------------------- the folder


@contextlib.contextmanager
def opened(files):
    """Write `files` into a fresh directory and make it the working directory."""
    root = tempfile.mkdtemp(prefix="arena-")
    for path, text in files.items():
        full = os.path.join(root, *path.split("/"))
        os.makedirs(os.path.dirname(full), exist_ok=True)
        with open(full, "w", encoding="utf-8") as handle:
            handle.write(text)

    saved_cwd = os.getcwd()
    saved_path = list(sys.path)
    saved_argv = list(sys.argv)
    saved_bytecode = sys.dont_write_bytecode
    sys.dont_write_bytecode = True
    os.chdir(root)
    sys.path.insert(0, root)
    importlib.invalidate_caches()
    try:
        yield root
    finally:
        for name in list(sys.modules):
            if name.startswith("_arena_test_") or _lives_in(sys.modules.get(name), root):
                del sys.modules[name]
        sys.modules.pop("pytest", None)
        sys.path_importer_cache.pop(root, None)
        os.chdir(saved_cwd)
        sys.path[:] = saved_path
        sys.argv = saved_argv
        sys.dont_write_bytecode = saved_bytecode
        shutil.rmtree(root, ignore_errors=True)


def _lives_in(module, root):
    """Whether a module was imported from the workspace, package or not."""
    location = getattr(module, "__file__", None) or ""
    if location.startswith(root):
        return True
    return any(str(entry).startswith(root) for entry in getattr(module, "__path__", None) or [])


def visible(filename, root):
    """The path of a traceback frame as the solver knows it, or None to hide it."""
    if filename.startswith(root):
        return relative(filename, root).replace(os.sep, "/")
    if not os.path.isabs(filename) and not filename.startswith("<"):
        return filename.replace(os.sep, "/")
    return None


def relative(text, root):
    """Paths inside the temporary folder, shown the way the solver sees them."""
    return text.replace(root + os.sep, "").replace(root + "/", "").replace(root, ".")


def short(value, limit=REPR_LIMIT):
    text = repr(value)
    return text if len(text) <= limit else text[: limit - 3] + "..."


# ------------------------------------------------------------ assert rewrite

_SYMBOLS = {
    ast.Eq: "==",
    ast.NotEq: "!=",
    ast.Lt: "<",
    ast.LtE: "<=",
    ast.Gt: ">",
    ast.GtE: ">=",
    ast.Is: "is",
    ast.IsNot: "is not",
    ast.In: "in",
    ast.NotIn: "not in",
}


class _AssertRewriter(ast.NodeTransformer):
    """`assert a == b` becomes a check whose message shows both values.

    Each side is evaluated once, into a temporary, the way pytest's own
    rewrite does, so a call with a side effect is not made twice.
    """

    def visit_Assert(self, node):
        test = node.test
        if node.msg is not None or not isinstance(test, ast.Compare) or len(test.ops) != 1:
            return node
        symbol = _SYMBOLS.get(type(test.ops[0]))
        if symbol is None:
            return node
        left = ast.Name(id="_arena_left", ctx=ast.Store())
        right = ast.Name(id="_arena_right", ctx=ast.Store())
        statements = [
            ast.Assign(targets=[left], value=test.left),
            ast.Assign(targets=[right], value=test.comparators[0]),
            ast.Assert(
                test=ast.Compare(
                    left=ast.Name(id="_arena_left", ctx=ast.Load()),
                    ops=test.ops,
                    comparators=[ast.Name(id="_arena_right", ctx=ast.Load())],
                ),
                msg=ast.Call(
                    func=ast.Name(id="_arena_explain", ctx=ast.Load()),
                    args=[
                        ast.Constant(symbol),
                        ast.Name(id="_arena_left", ctx=ast.Load()),
                        ast.Name(id="_arena_right", ctx=ast.Load()),
                    ],
                    keywords=[],
                ),
            ),
        ]
        for statement in statements:
            ast.copy_location(statement, node)
        return statements


def _explain(symbol, left, right):
    detail = _detail(left, right) if symbol == "==" else []
    limit = 80 if detail else REPR_LIMIT
    head = "assert %s %s %s" % (short(left, limit), symbol, short(right, limit))
    return "\n".join([head] + ["  " + line for line in detail])


def _detail(left, right):
    """The part of a failed == worth reading, the way pytest shows it."""
    if isinstance(left, str) and isinstance(right, str) and ("\n" in left + right or len(left + right) > 80):
        lines = [
            line
            for line in difflib.ndiff(right.splitlines(), left.splitlines())
            if not line.startswith("?")
        ]
        return ["Full diff (- right, + left):"] + ["  " + line for line in lines[:40]]
    if isinstance(left, dict) and isinstance(right, dict):
        found = []
        for key in right:
            if key in left and left[key] != right[key]:
                found.append("%s: %s != %s" % (short(key, 40), short(left[key], 60), short(right[key], 60)))
        extra = [key for key in left if key not in right]
        missing = [key for key in right if key not in left]
        lines = ["Differing items:"] + ["  " + line for line in found] if found else []
        if extra:
            lines.append("Left contains extra keys: %s" % short(extra, 120))
        if missing:
            lines.append("Right contains extra keys: %s" % short(missing, 120))
        return lines
    if isinstance(left, (list, tuple)) and isinstance(right, (list, tuple)):
        for index, (mine, theirs) in enumerate(zip(left, right)):
            if mine != theirs:
                return ["At index %d diff: %s != %s" % (index, short(mine, 100), short(theirs, 100))]
        if len(left) != len(right):
            return ["Left has %d items, right has %d" % (len(left), len(right))]
    return []


# ------------------------------------------------------------ pytest stand in


class Skipped(Exception):
    pass


class Failed(AssertionError):
    pass


class _ExceptionInfo:
    def __init__(self):
        self.type = None
        self.value = None


class _Raises:
    def __init__(self, expected, match=None):
        self.expected = expected
        self.match = match
        self.info = _ExceptionInfo()

    def __enter__(self):
        return self.info

    def __exit__(self, kind, value, tb):
        name = getattr(self.expected, "__name__", str(self.expected))
        if kind is None:
            raise Failed("DID NOT RAISE %s" % name)
        if not issubclass(kind, self.expected):
            return False
        if self.match is not None and not re.search(self.match, str(value)):
            raise Failed(
                "Regex pattern did not match.\n Regex: %r\n Input: %r" % (self.match, str(value))
            )
        self.info.type = kind
        self.info.value = value
        return True


class _Approx:
    def __init__(self, expected, rel=1e-6, abs=1e-12):
        self.expected = expected
        self.rel = rel
        self.abs = abs

    def __eq__(self, other):
        try:
            return abs(other - self.expected) <= max(self.rel * abs(self.expected), self.abs)
        except TypeError:
            return False

    def __repr__(self):
        return "%r +- %.1e" % (self.expected, max(self.rel * abs(self.expected), self.abs))


class _Mark:
    def parametrize(self, names, values):
        names = [part.strip() for part in names.split(",")] if isinstance(names, str) else list(names)

        def decorate(function):
            function._arena_params = (names, list(values))
            return function

        return decorate

    def __getattr__(self, _name):
        return lambda *args, **kwargs: (lambda function: function)


class _Capsys:
    def __init__(self):
        self._out = io.StringIO()
        self._err = io.StringIO()

    def readouterr(self):
        captured = types.SimpleNamespace(out=self._out.getvalue(), err=self._err.getvalue())
        self._out.seek(0)
        self._out.truncate()
        self._err.seek(0)
        self._err.truncate()
        return captured


def _pytest_module():
    module = types.ModuleType("pytest")
    module.raises = _Raises
    module.approx = _Approx
    module.mark = _Mark()

    def skip(reason=""):
        raise Skipped(reason)

    def fail(reason=""):
        raise Failed(reason)

    def fixture(*args, **_kwargs):
        if args and callable(args[0]):
            return args[0]
        return lambda function: function

    module.skip = skip
    module.fail = fail
    module.fixture = fixture
    return module


# ------------------------------------------------------------ collection


def _is_test_file(name):
    return name.endswith(".py") and (name.startswith("test_") or name[:-3].endswith("_test"))


def _test_files(target, root):
    full = os.path.join(root, target)
    if os.path.isfile(full):
        return [target]
    found = []
    for folder, dirs, names in os.walk(full):
        dirs.sort()
        for name in sorted(names):
            if _is_test_file(name):
                found.append(os.path.relpath(os.path.join(folder, name), root).replace(os.sep, "/"))
    return found


def _load(path, root):
    """Import one test file with its asserts rewritten."""
    with open(os.path.join(root, path), encoding="utf-8") as handle:
        source = handle.read()
    tree = _AssertRewriter().visit(ast.parse(source, filename=path))
    ast.fix_missing_locations(tree)
    name = "_arena_test_" + re.sub(r"\W", "_", path[:-3])
    module = types.ModuleType(name)
    module.__file__ = os.path.join(root, path)
    module._arena_explain = _explain
    sys.modules[name] = module
    exec(compile(tree, path, "exec"), module.__dict__)
    return module


def _expand(qualname, function, owner=None):
    """(node id, callable, kwargs) for a function and its parametrized copies."""
    params = getattr(function, "_arena_params", None)
    if not params:
        return [(qualname, function, owner, {})]
    names, rows = params
    items = []
    for index, row in enumerate(rows):
        row = row if isinstance(row, (tuple, list)) and len(names) > 1 else (row,)
        label = "-".join(str(value) for value in row) if all(
            isinstance(value, (int, float, str, bool)) for value in row
        ) else str(index)
        items.append(("%s[%s]" % (qualname, label), function, owner, dict(zip(names, row))))
    return items


def _collect(module):
    items = []
    for name, value in list(vars(module).items()):
        if name.startswith("test") and inspect.isfunction(value) and value.__module__ == module.__name__:
            items.extend(_expand(name, value))
        elif name.startswith("Test") and inspect.isclass(value):
            for attr, member in vars(value).items():
                if attr.startswith("test") and inspect.isfunction(member):
                    items.extend(_expand("%s::%s" % (name, attr), member, value))
    return items


# ------------------------------------------------------------ running


def _call(function, owner, kwargs, root):
    """Run one test. Returns (outcome, report)."""
    capsys = None
    wanted = [
        name
        for name in inspect.signature(function).parameters
        if name not in kwargs and name != "self"
    ]
    for name in wanted:
        if name == "tmp_path":
            import pathlib

            kwargs["tmp_path"] = pathlib.Path(tempfile.mkdtemp(dir=root, prefix="tmp_path-"))
        elif name == "capsys":
            capsys = _Capsys()
            kwargs["capsys"] = capsys
        else:
            return "error", "E   fixture '%s' not found" % name

    target = function
    if owner is not None:
        target = getattr(owner(), function.__name__)
    try:
        if capsys is not None:
            with contextlib.redirect_stdout(capsys._out), contextlib.redirect_stderr(capsys._err):
                target(**kwargs)
        else:
            target(**kwargs)
    except Skipped as skip:
        return "skipped", str(skip)
    except KeyboardInterrupt:
        raise
    except BaseException as error:  # noqa: BLE001 - a test may raise anything
        return "failed", _failure_text(error, root)
    return "passed", ""


def _failure_text(error, root):
    """A --tb=short style report: one frame per line of solver visible code."""
    lines = []
    frames = traceback.extract_tb(error.__traceback__)
    for frame in frames:
        shown = visible(frame.filename, root)
        if shown is None or shown.startswith("tmp_path-"):
            continue
        lines.append("%s:%d: in %s" % (shown, frame.lineno, frame.name))
        if frame.line:
            lines.append("    " + frame.line.strip())
    message = str(error)
    kind = type(error).__name__
    if kind == "Failed":
        head = "Failed: " + message if message else "Failed"
    elif isinstance(error, AssertionError) and message.startswith("assert "):
        head = message
    else:
        head = kind + (": " + message if message else "")
    for text in head.splitlines() or [head]:
        lines.append("E   " + text)
    return relative("\n".join(lines), root)


# ------------------------------------------------------------ calls

CALLS_SHOWN = 36
CALLS_CHARS = 2800
CALLS_KEPT = 3000
CALLS_WIDTH = 200
CALLS_TOOL = 3  # 4 is the review engine's, see engine.py
_GENERATORS = inspect.CO_GENERATOR | inspect.CO_COROUTINE | inspect.CO_ASYNC_GENERATOR

_brief = reprlib.Repr()
_brief.maxlevel = 3
_brief.maxdict = _brief.maxlist = _brief.maxtuple = _brief.maxset = 5
_brief.maxstring = 60
_brief.maxother = 130
# <rides.pricing.PricingService object at 0x000001702F50B230> says no more than its name.
_ADDRESS = re.compile(r"<(?:function |bound method )?(?:[\w.]+(?:\.<locals>)?\.)?(<lambda>|\w+)(?: object| instance| of [^>]*)? at 0x[0-9a-fA-F]+>")


class _Calls:
    """What the project's own functions were called with and gave back.

    An assert says where a wrong number shows. The number that went wrong
    first is further down, and this is the quickest way to see it without a
    debugger: `to_cents('1.15') -> 114`. A list or an object that was changed
    behind the back of whoever holds it is marked, for a bug nothing else shows.

    Without the story it only notes which functions ran, at next to no cost.
    """

    def __init__(self, root, story=True):
        self.root = root
        self.story = story
        self.ran = {}  # (path, function), in the order they first ran
        self.lines = []  # [depth, call, result, note]
        self.stack = []
        self.given = {}  # id -> (value, how it looked, what was in it, who returned it)
        self.shared = []
        self.busy = False

    def __enter__(self):
        watch = sys.monitoring
        watch.use_tool_id(CALLS_TOOL, "arena-calls")
        watch.register_callback(CALLS_TOOL, watch.events.PY_START, self._start)
        watch.register_callback(CALLS_TOOL, watch.events.PY_RETURN, self._end)
        watch.register_callback(CALLS_TOOL, watch.events.PY_UNWIND, self._unwind)
        watch.set_events(CALLS_TOOL, watch.events.PY_START | watch.events.PY_RETURN | watch.events.PY_UNWIND)
        watch.restart_events()
        return self

    def __exit__(self, *_):
        watch = sys.monitoring
        watch.set_events(CALLS_TOOL, 0)
        for event in (watch.events.PY_START, watch.events.PY_RETURN, watch.events.PY_UNWIND):
            watch.register_callback(CALLS_TOOL, event, None)
        watch.free_tool_id(CALLS_TOOL)

    def _counts(self, code):
        """Whether a function is the project's own, has a name, and runs once from start to end."""
        return self._home(code) is not None and not code.co_name.startswith(("<", "__")) and not code.co_flags & _GENERATORS

    def _home(self, code):
        """The file of the project a function is in, or None."""
        if not code.co_filename.startswith(self.root):
            return None
        path = visible(code.co_filename, self.root)
        return None if path.startswith(("tests/", "tmp_path-")) else path

    def _show(self, value):
        # A repr may be the project's own code, and that is not part of the story.
        self.busy = True
        try:
            text = _ADDRESS.sub(lambda found: "<%s>" % found[1].strip("<>"), _brief.repr(value))
            return relative(relative(text, self.root), self.root.replace(os.sep, "/")).replace("\n", " ")
        except BaseException:  # noqa: BLE001 - somebody else's __repr__
            return "<%s>" % type(value).__name__
        finally:
            self.busy = False

    def _inside(self, value):
        """What a list or a dict holds, to say later which part of it changed."""
        if isinstance(value, dict):
            return {key: self._show(item) for key, item in itertools.islice(value.items(), 200)}
        if isinstance(value, list):
            return {at: self._show(item) for at, item in enumerate(value[:200])}
        return None

    def _share(self, before, now, giver, taker):
        """A copy of a list still has the same objects in it, which is the kind of thing nobody sees in a diff."""
        for key in before or ():
            if key in now and now[key] != before[key] and len(self.shared) < 3:
                self.shared.append(
                    "%s returned [%r] as %s.\n  By the time %s got it, it was %s.\n  The object inside is shared, not copied: it was changed somewhere else in between."
                    % (giver, key, before[key], taker, now[key])
                )
                return

    def _start(self, code, _offset):
        if self.busy:
            return None
        home = self._home(code)
        name = code.co_qualname.split(".<locals>")[0]
        if home and not name.startswith("<"):
            self.ran[home, name] = True
        if not self.story or not self._counts(code):
            return sys.monitoring.DISABLE
        if len(self.lines) >= CALLS_KEPT:
            self.stack.append(None)
            return None
        values = sys._getframe(1).f_locals
        count = code.co_argcount + code.co_kwonlyargcount
        shown = []
        changed = ""
        for name in code.co_varnames[:count]:
            if name in ("self", "cls") or name not in values:
                continue
            value = values[name]
            shown.append(self._show(value))
            _, before, inside, giver = self.given.get(id(value), (None, shown[-1], None, ""))
            if before != shown[-1]:
                changed = "   (changed since %s returned it)" % giver
                self._share(inside, self._inside(value), giver, code.co_qualname)
        line = [sum(1 for entry in self.stack if entry), "%s(%s)" % (code.co_qualname, ", ".join(shown)), "", changed]
        self.lines.append(line)
        self.stack.append(line)
        return None

    def _end(self, code, _offset, value):
        if self.busy:
            return None
        if not self.story or not self._counts(code):
            return sys.monitoring.DISABLE
        line = self.stack.pop() if self.stack else None
        if line and value is not None:
            shown = self._show(value)
            line[2] = " -> " + shown
            # Keeping the value keeps its id from being given to another one.
            if type(value).__hash__ is None:
                self.given[id(value)] = (value, shown, self._inside(value), code.co_qualname)
        return None

    def _unwind(self, code, _offset, error):
        if self.busy or not self.story or not self._counts(code):
            return None
        line = self.stack.pop() if self.stack else None
        if line:
            line[2] = " raises %s" % self._show(error)
        return None

    def report(self, elsewhere):
        """The calls, the functions behind them, and the ones no passing test gets to (`elsewhere` is what those ran)."""
        parts = [self._calls()] + self.shared
        if self.ran:
            files = {}
            for path, name in self.ran:
                files.setdefault(path, []).append(name)
            width = max(map(len, files))
            parts.append("\n".join(["it went through"] + ["  %s  %s" % (path.ljust(width), ", ".join(names)) for path, names in files.items()]))
            alone = [name for path, name in self.ran if (path, name) not in elsewhere]
            # Most of them says nothing. A few are the first place to look.
            if elsewhere and 0 < len(alone) <= len(self.ran) // 2:
                parts.append("and no test that passes gets to\n  " + ", ".join(alone))
        return "\n\n".join(parts)

    def _calls(self):
        lines = []  # [depth, text, how often in a row]
        for depth, call, result, changed in self.lines:
            room = CALLS_WIDTH - len(result) if len(result) < CALLS_WIDTH // 2 else CALLS_WIDTH // 2
            text = "  " * depth + (call if len(call) <= room else call[: room - 4] + "...)") + result[:CALLS_WIDTH] + changed
            if lines and lines[-1][1] == text:
                lines[-1][2] += 1
            else:
                lines.append([depth, text, 1])
        text = "(it called nothing of the project)"
        for room in range(CALLS_SHOWN, 8, -4) if lines else ():
            shown = list(lines)
            while len(shown) > room:
                self._thin(shown, len(shown) - room)
            text = "\n".join(text if times == 1 else "%s   (%d times)" % (text, times) for _, text, times in shown)
            if len(text) <= CALLS_CHARS:
                break
        return text

    @staticmethod
    def _thin(lines, extra):
        """Leave out calls where there are most of them, the ones furthest down first."""
        starts = [at for at, line in enumerate(lines) if not line[0]] + [len(lines)]
        start, end = max(zip(starts, starts[1:]), key=lambda part: part[1] - part[0])
        if end - start == 1:
            start, end = 0, len(lines)
        deepest = max(line[0] for line in lines[start:end])
        there = [at for at in range(start, end) if lines[at][0] == deepest]
        if deepest and len(there) <= extra:
            for at in reversed(there):
                del lines[at]
            return
        # Some of them can stay: the first few and the last few.
        first = (len(there) - extra - 1) // 2
        gone = there[first : first + extra + 1]
        lines[gone[0]] = [deepest, "%s... %d more ..." % ("  " * deepest, len(gone)), 1]
        for at in reversed(gone[1:]):
            del lines[at]


def _banner(text, fill="="):
    text = " %s " % text if text else ""
    side = max(WIDTH - len(text), 2)
    return fill * (side // 2) + text + fill * (side - side // 2)


def _parse_pytest_args(args):
    options = {"targets": [], "keyword": None, "quiet": False, "verbose": False, "first": False, "calls": False}
    index = 0
    while index < len(args):
        arg = args[index]
        if arg == "-k" and index + 1 < len(args):
            options["keyword"] = args[index + 1]
            index += 1
        elif arg.startswith("-k") and len(arg) > 2:
            options["keyword"] = arg[2:]
        elif arg in ("-q", "--quiet"):
            options["quiet"] = True
        elif arg in ("-v", "--verbose"):
            options["verbose"] = True
        elif arg in ("-x", "--exitfirst"):
            options["first"] = True
        elif arg == "--calls":
            options["calls"] = True
        elif arg.startswith("-"):
            pass
        else:
            options["targets"].append(arg)
        index += 1
    return options


def _keyword_matches(expression, node_id):
    if not expression:
        return True
    expression = expression.strip()
    if expression.startswith("not "):
        return expression[4:].strip() not in node_id
    return expression in node_id


def pytest_main(args, root, out):
    """Collect and run tests, print a pytest shaped report. Returns the exit code."""
    options = _parse_pytest_args(args)
    targets = options["targets"] or (["tests"] if os.path.isdir(os.path.join(root, "tests")) else ["."])
    started = time.perf_counter()
    sys.modules["pytest"] = _pytest_module()

    selected = []   # (path, node id, function, owner, kwargs)
    errors = []     # (path, report)
    for target in targets:
        path, _, only = target.partition("::")
        path = path.rstrip("/") or "."
        if not os.path.exists(os.path.join(root, path)):
            out.write("ERROR: file or directory not found: %s\n" % target)
            return 4
        for test_file in _test_files(path, root):
            try:
                module = _load(test_file, root)
            except BaseException as error:  # noqa: BLE001
                errors.append((test_file, _failure_text(error, root)))
                continue
            for node_id, function, owner, kwargs in _collect(module):
                if only and node_id != only and not node_id.startswith(only + "["):
                    continue
                if not _keyword_matches(options["keyword"], node_id):
                    continue
                selected.append((test_file, node_id, function, owner, kwargs))

    out.write(_banner("test session starts") + "\n")
    count = len(selected)
    out.write("collected %d item%s%s\n\n" % (count, "" if count == 1 else "s",
                                            " / %d error" % len(errors) if errors else ""))

    results = []
    current = None
    line = ""
    stopped = False
    called = None   # (node id, its calls) of the first test that failed
    elsewhere = {}  # the functions that tests which pass went through
    for index, (test_file, node_id, function, owner, kwargs) in enumerate(selected):
        if options["calls"]:
            with _Calls(root, story=not called) as calls:
                outcome, report = _call(function, owner, dict(kwargs), root)
            if outcome == "passed":
                elsewhere.update(calls.ran)
            elif outcome == "failed" and not called:
                called = (node_id, calls)
        else:
            outcome, report = _call(function, owner, dict(kwargs), root)
        results.append((test_file, node_id, outcome, report))
        if options["verbose"]:
            out.write("%s::%s %s\n" % (test_file, node_id, outcome.upper()))
        elif not options["quiet"]:
            if test_file != current:
                if current is not None:
                    out.write(line + "\n")
                current = test_file
                line = test_file + " "
            line += {"passed": ".", "failed": "F", "skipped": "s", "error": "E"}[outcome]
            done = index + 1
            if done == count or selected[done][0] != test_file:
                percent = "[%3d%%]" % int(100 * done / count)
                line = line.ljust(WIDTH - len(percent)) + percent
        if options["first"] and outcome in ("failed", "error"):
            stopped = True
            break
    if current is not None and not options["verbose"] and not options["quiet"]:
        out.write(line + "\n")

    failed = [item for item in results if item[2] in ("failed", "error")]
    if errors:
        out.write("\n" + _banner("ERRORS") + "\n")
        for test_file, report in errors:
            out.write(_banner("ERROR collecting " + test_file, "_") + "\n" + report + "\n")
    if failed:
        out.write("\n" + _banner("FAILURES") + "\n")
        for test_file, node_id, _outcome, report in failed:
            out.write(_banner(node_id.replace("::", "."), "_") + "\n" + report + "\n\n")
        if called:
            out.write(_banner("calls in " + called[0].replace("::", ".")) + "\n" + called[1].report(elsewhere) + "\n\n")
        out.write(_banner("short test summary info") + "\n")
        for test_file, node_id, _outcome, report in failed:
            first = next((line[4:] for line in report.splitlines() if line.startswith("E   ")), "")
            out.write("FAILED %s::%s - %s\n" % (test_file, node_id, first[:WIDTH]))
    if stopped:
        out.write("!!! stopping after 1 failure !!!\n")

    passed = sum(1 for item in results if item[2] == "passed")
    skipped = sum(1 for item in results if item[2] == "skipped")
    parts = []
    if failed:
        parts.append("%d failed" % len(failed))
    if passed:
        parts.append("%d passed" % passed)
    if skipped:
        parts.append("%d skipped" % skipped)
    if errors:
        parts.append("%d error%s" % (len(errors), "" if len(errors) == 1 else "s"))
    if not parts:
        parts.append("no tests ran")
    elapsed = time.perf_counter() - started
    out.write(_banner("%s in %.2fs" % (", ".join(parts), elapsed)) + "\n")
    if errors:
        return 2
    if failed:
        return 1
    return 0 if results else 5


# ------------------------------------------------------------ commands


def _run_script(path, args, root, out):
    if not os.path.isfile(os.path.join(root, path)):
        out.write("python: can't open file '%s': [Errno 2] No such file or directory\n" % path)
        return 2
    sys.argv = [path] + list(args)
    try:
        runpy.run_path(path, run_name="__main__")
    except SystemExit as stop:
        code = stop.code
        if code is None:
            return 0
        if isinstance(code, int):
            return code
        out.write(str(code) + "\n")
        return 1
    except BaseException as error:  # noqa: BLE001 - shown to the solver
        out.write("Traceback (most recent call last):\n")
        for frame in traceback.extract_tb(error.__traceback__):
            shown = visible(frame.filename, root)
            if shown is None:
                continue
            out.write('  File "%s", line %d, in %s\n' % (shown, frame.lineno, frame.name))
            if frame.line:
                out.write("    %s\n" % frame.line.strip())
        out.write(relative("".join(traceback.format_exception_only(type(error), error)), root))
        return 1
    return 0


def _python(args, root, out):
    if not args:
        out.write("The interactive interpreter is not available here. Run a file, for example: python main.py\n")
        return 2
    if args[0] == "-m" and len(args) > 1 and args[1] == "pytest":
        return pytest_main(args[2:], root, out)
    if args[0] == "-m":
        out.write("python -m %s is not available here. Try: python -m pytest\n" % (args[1] if len(args) > 1 else ""))
        return 2
    if args[0] == "-c" and len(args) > 1:
        try:
            exec(compile(args[1], "<string>", "exec"), {"__name__": "__main__"})
        except BaseException as error:  # noqa: BLE001
            out.write("".join(traceback.format_exception_only(type(error), error)))
            return 1
        return 0
    return _run_script(args[0], args[1:], root, out)


def run_command(files_json, command):
    """Run one shell line against the workspace. Returns JSON {output, code}."""
    files = json.loads(files_json)
    try:
        argv = shlex.split(command)
    except ValueError as error:
        return json.dumps({"output": "parse error: %s\n" % error, "code": 2})
    out = io.StringIO()
    code = 0
    with opened(files) as root:
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(out):
            try:
                if argv[0] in ("python", "python3"):
                    code = _python(argv[1:], root, out)
                elif argv[0] == "pytest":
                    code = pytest_main(argv[1:], root, out)
                else:
                    out.write("%s: command not found\n" % argv[0])
                    code = 127
            except BaseException as error:  # noqa: BLE001 - never kill the terminal
                out.write("internal error: %s\n" % error)
                code = 1
    return json.dumps({"output": relative(out.getvalue(), root), "code": code})


def run_graded_test(files, tests, node):
    """Run one grading test against the solver's files. 'PASSED' or the failure.

    The grading copies of every test file are written over the solver's, so
    editing a visible test cannot change the grade.
    """
    merged = dict(files)
    merged.update(tests)
    path, _, name = node.partition("::")
    out = io.StringIO()
    with opened(merged) as root:
        sys.modules["pytest"] = _pytest_module()
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
            try:
                module = _load(path, root)
                items = [item for item in _collect(module) if item[0] == name]
                if not items:
                    return "ERROR: no test named %s" % node
                outcome, report = _call(items[0][1], items[0][2], dict(items[0][3]), root)
            except BaseException as error:  # noqa: BLE001
                outcome, report = "failed", _failure_text(error, root)
        out.write("PASSED" if outcome == "passed" else report or outcome.upper())
    return out.getvalue()
