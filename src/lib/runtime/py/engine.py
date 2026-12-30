"""The review engine: grades a whole repository at any moment of a round.

A chess engine says how good a position is. This one does the same for a
repository in the middle of an interview: it runs every grading test against
a snapshot of the files and says which pass. The replay calls it once per
decision, so accepting or rejecting a diff is judged by what it did to the
tests rather than by an opinion.

Two jobs, one entry point each:

  grade    every grading test against one snapshot, and on request which lines
           of a diff each test ran through, so a failure can be pinned to the
           line that causes it
  explain  questions about the code in front of the reader, "what does this
           give?", with the answer taken from running it and the wrong options
           taken from running slightly broken copies of it

Every test gets freshly imported modules, the way the judge runs it, so state
one test leaves behind cannot reach the next. It is fast because a file is
compiled once per version and imported from memory after that: a snapshot
differs from the one before it by a file or two.

Runs under Pyodide and CPython alike, standard library only.
"""

import ast
import contextlib
import copy
import importlib
import importlib.machinery
import io
import json
import linecache
import os
import random
import re
import sys
import textwrap
import time
import tokenize
import types

try:
    import oop_workspace as ws
except ImportError:  # the scripts load it from the source tree
    import workspace as ws

TOOL = 4
MESSAGE_LIMIT = 400
TEST_SECONDS = 3.0
SUITE_SECONDS = 12.0


# ---------------------------------------------------------------- snapshots

_compiled = {}


def _remember(key, build):
    """Compiled code, kept between snapshots because most files do not change."""
    if key not in _compiled:
        if len(_compiled) > 500:
            _compiled.clear()
        _compiled[key] = build()
    return _compiled[key]


def module_code(path, source):
    return _remember(("module", path, source), lambda: compile(source, path, "exec", dont_inherit=True))


def test_code(path, source):
    def build():
        tree = ws._AssertRewriter().visit(ast.parse(source, filename=path))
        ast.fix_missing_locations(tree)
        return compile(tree, path, "exec", dont_inherit=True)

    return _remember(("test", path, source), build)


def broken_files(files):
    """Python files that do not even parse, which is what a pause mid-line leaves."""
    found = []
    for path in sorted(files):
        if not path.endswith(".py"):
            continue
        try:
            module_code(path, files[path])
        except (SyntaxError, ValueError) as error:
            found.append(
                {
                    "path": path,
                    "line": getattr(error, "lineno", None) or 1,
                    "message": getattr(error, "msg", None) or str(error),
                }
            )
    return found


class Importer:
    """Imports the snapshot's modules from memory instead of from the folder.

    It looks where a real import would, in the same order: a grading test may
    put its own folder first on sys.path, to be sure it gets its own copy of
    something the solver can edit.
    """

    def __init__(self, files, root):
        self.files = files
        self.root = root
        self.loaded = {}
        self.folders = set()
        for path in files:
            parts = path.split("/")
            for depth in range(1, len(parts)):
                self.folders.add("/".join(parts[:depth]))
        self.inside = {root: "", "": ""}

    def _prefix(self, entry):
        """A sys.path entry as a folder of the snapshot, "" for its top, None outside it."""
        if entry not in self.inside:
            relative = os.path.relpath(entry, self.root).replace(os.sep, "/") if os.path.isabs(entry) else None
            self.inside[entry] = relative + "/" if relative in self.folders else None
        return self.inside[entry]

    def find_spec(self, name, path=None, _target=None):
        last = name.rpartition(".")[2]
        for entry in sys.path if path is None else path:
            prefix = self._prefix(entry)
            if prefix is None:
                continue
            for found, package in ((prefix + last + "/__init__.py", True), (prefix + last + ".py", False)):
                if found in self.files:
                    self.loaded[name] = found
                    full = os.path.join(self.root, *found.split("/"))
                    spec = importlib.machinery.ModuleSpec(name, self, origin=full, is_package=package)
                    spec.has_location = True
                    if package:
                        spec.submodule_search_locations = [os.path.dirname(full)]
                    return spec
            if prefix + last in self.folders:
                self.loaded[name] = None
                spec = importlib.machinery.ModuleSpec(name, None, is_package=True)
                spec.submodule_search_locations = [os.path.join(self.root, *(prefix + last).split("/"))]
                return spec
        return None

    def create_module(self, _spec):
        return None

    def exec_module(self, module):
        path = os.path.relpath(module.__spec__.origin, self.root).replace(os.sep, "/")
        exec(module_code(path, self.files[path]), module.__dict__)


@contextlib.contextmanager
def checkout(files):
    """`files` in a folder of their own, with their modules importable."""
    with ws.opened(files) as root:
        linecache.clearcache()
        importer = Importer(files, root)
        # After the built in finders and before the path, where a real run looks too.
        place = next((i for i, finder in enumerate(sys.meta_path) if finder is importlib.machinery.PathFinder), 0)
        sys.meta_path.insert(place, importer)
        sys.modules["pytest"] = ws._pytest_module()
        try:
            yield root
        finally:
            sys.meta_path.remove(importer)


def forget(root):
    """Drop every module imported from the checkout, so the next test starts clean."""
    names = [name for name in sys.modules if name.startswith("_arena_test_")]
    for finder in sys.meta_path:
        if isinstance(finder, Importer) and finder.root == root:
            names += finder.loaded
            finder.loaded = {}
    for name in names:
        sys.modules.pop(name, None)


def load_test(path, source, root):
    module = types.ModuleType("_arena_test_" + re.sub(r"\W", "_", path[:-3]))
    module.__file__ = os.path.join(root, path)
    module._arena_explain = ws._explain
    sys.modules[module.__name__] = module
    exec(test_code(path, source), module.__dict__)
    return module


@contextlib.contextmanager
def quiet():
    with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
        yield


# ---------------------------------------------------------------- watching


class TooLong(BaseException):
    """Raised inside code that has been looping for too long."""


class Watch:
    """Which watched lines ran, one test at a time, and a stop for endless loops.

    Built on sys.monitoring. A line reports once and is then switched off until
    the next test, so coverage costs next to nothing.
    """

    def __init__(self, lines=None):
        self.lines = {path: set(wanted) for path, wanted in (lines or {}).items()}
        self.hit = set()
        self.jumps = 0
        self.budget = None
        self.deadline = 0.0

    def __enter__(self):
        events = sys.monitoring.events
        sys.monitoring.use_tool_id(TOOL, "arena-review")
        sys.monitoring.register_callback(TOOL, events.JUMP, self._jump)
        sys.monitoring.register_callback(TOOL, events.LINE, self._line)
        sys.monitoring.set_events(TOOL, events.JUMP | (events.LINE if self.lines else 0))
        return self

    def __exit__(self, *_):
        events = sys.monitoring.events
        sys.monitoring.set_events(TOOL, 0)
        for event in (events.JUMP, events.LINE):
            sys.monitoring.register_callback(TOOL, event, None)
        sys.monitoring.free_tool_id(TOOL)

    def _line(self, code, line):
        wanted = self.lines.get(code.co_filename)
        if wanted is not None and line in wanted:
            self.hit.add((code.co_filename, line))
        return sys.monitoring.DISABLE

    def _jump(self, code, _offset, _destination):
        # The repository's own code has a relative file name, the library's does not.
        if os.path.isabs(code.co_filename) or code.co_filename.startswith("<"):
            return sys.monitoring.DISABLE
        self.jumps += 1
        if self.budget is not None and self.jumps > self.budget:
            raise TooLong()
        if self.jumps % 2000 == 0 and time.perf_counter() > self.deadline:
            raise TooLong()
        return None

    def start(self, seconds=TEST_SECONDS, budget=None):
        self.hit = set()
        self.jumps = 0
        self.budget = budget
        self.deadline = time.perf_counter() + seconds
        sys.monitoring.restart_events()


# ------------------------------------------------------------------ grading


def headline(report):
    """The one line of a failure worth showing in a list."""
    lines = [line[4:] for line in report.splitlines() if line.startswith("E   ")]
    text = lines[0] if lines else report.strip().splitlines()[-1] if report.strip() else ""
    return text[:MESSAGE_LIMIT]


def run_suite(root, tests, watch):
    """Every test in `tests`, each on freshly imported modules.

    Yields (node id, passed, report, lines hit).
    """
    until = time.perf_counter() + SUITE_SECONDS
    search = list(sys.path)
    for path, source in tests.items():
        names = None
        index = 0
        while names is None or index < len(names):
            spent = time.perf_counter() > until
            node = "%s::%s" % (path, names[index]) if names else path
            watch.start(0.2 if spent else TEST_SECONDS)
            try:
                with quiet():
                    items = ws._collect(load_test(path, source, root))
                    if names is None:
                        names = [item[0] for item in items]
                        if not names:
                            break
                        node = "%s::%s" % (path, names[0])
                    item = items[index]
                    # A `def` line runs when its module is imported, for every
                    # test alike, so only what runs from here on says anything.
                    watch.start(0.2 if spent else TEST_SECONDS)
                    outcome, report = ws._call(item[1], item[2], dict(item[3]), root)
            except BaseException as error:  # noqa: BLE001 - the repository may not import at all
                if names is None:
                    names = re.findall(r"^def (test_\w+)\(", source, re.M)
                    if not names:
                        break
                    node = "%s::%s" % (path, names[0])
                slow = isinstance(error, TooLong)
                outcome, report = "failed", "E   Timed out" if slow else ws._failure_text(error, root)
            finally:
                forget(root)
                sys.path[:] = search
            if outcome != "passed" and "TooLong" in report:
                report = "E   Timed out"
            yield node, outcome == "passed", "" if outcome == "passed" else report or outcome.upper(), sorted(watch.hit)
            index += 1


def base_name(node):
    """`tests/test_a.py::test_b[3-4]` is one row of `tests/test_a.py::test_b`."""
    return node.split("[", 1)[0]


def run_graded_suite(files, tests):
    """The judge's Submit: {node id: 'PASSED' or the full report} for every test.

    The grading copies are written over the solver's, so editing a visible
    test cannot change the result.
    """
    merged = dict(files)
    merged.update(tests)
    results = {}
    with checkout(merged) as root, Watch() as watch:
        for node, ok, report, _hit in run_suite(root, tests, watch):
            name = base_name(node)
            if results.get(name, "PASSED") == "PASSED":
                results[name] = "PASSED" if ok else report
    return results


def suite_json(payload):
    request = json.loads(payload)
    return json.dumps(run_graded_suite(request["files"], request["tests"]))


def grade(files, tests, watch=None):
    """One snapshot against every grading test, for the replay.

    `watch` is {path: [line, ...]}: the lines a diff touched. With it the
    result also names the failing tests that run through those lines, and
    ranks the lines by how much the failures depend on them.
    """
    merged = dict(files)
    merged.update(tests)
    passed, failed, ran = {}, {}, {}
    with checkout(merged) as root, Watch(watch) as watching:
        for node, ok, report, hit in run_suite(root, tests, watching):
            name = base_name(node)
            passed[name] = passed.get(name, True) and ok
            if not ok and name not in failed:
                failed[name] = headline(report)
            ran.setdefault(name, set()).update(hit)
    result = {
        "broken": broken_files(files),
        "passed": [name for name, ok in passed.items() if ok],
        "failed": failed,
    }
    if watch:
        result["through"] = [name for name in failed if ran.get(name)]
        result["suspects"] = suspects(passed, ran)
    return result


def suspects(passed, ran):
    """Changed lines ranked by how much the failures depend on them.

    Spectrum based fault localization with the Ochiai score: a line that most
    failing tests run and few passing tests run is where to look first.
    """
    failing = [name for name, ok in passed.items() if not ok and ran.get(name)]
    ranked = []
    for path, line in {line for hit in ran.values() for line in hit}:
        bad = sum(1 for name in failing if (path, line) in ran[name])
        good = sum(1 for name, ok in passed.items() if ok and (path, line) in ran.get(name, ()))
        if bad:
            ranked.append([path, line, round(bad / ((len(failing) * (bad + good)) ** 0.5), 3)])
    return sorted(ranked, key=lambda entry: (-entry[2], entry[0], entry[1]))[:40]


def grade_json(payload):
    request = json.loads(payload)
    return json.dumps(grade(request["files"], request["tests"], request.get("watch")))


# --------------------------------------------------------------- explaining
#
# A question is something a grading test checks: its setup, then "what is
# this?". The right answer is what the code gives. Each wrong option is what
# the same test sees when one small thing in the code is different, so a wrong
# pick points at the line that was misread.

REPR_MAX = 90
SCENE_LINES = 12
HELPER_LINES = 26
MUTANTS_EACH = 26
LOOP_BUDGET = 20_000
EXPLAIN_SECONDS = 5.0
OPAQUE = re.compile(r" at 0x[0-9a-fA-F]+")


def tidy(value):
    """A repr short and plain enough to read in a question, or None."""
    try:
        text = repr(value)
    except Exception:  # noqa: BLE001 - a half built object may not have one
        return None
    if len(text) > REPR_MAX or "\n" in text or OPAQUE.search(text):
        return None
    return text


def functions_in(source):
    """{qualified name: node} for top level functions and methods."""
    found = {}
    for node in ast.parse(source).body:
        if isinstance(node, ast.FunctionDef):
            found[node.name] = node
        elif isinstance(node, ast.ClassDef):
            for member in node.body:
                if isinstance(member, ast.FunctionDef):
                    found["%s.%s" % (node.name, member.name)] = member
    return found


def without_comments(text):
    """Source with comments gone, since a test's comments give its answer away."""
    lines = text.split("\n")
    try:
        for token in tokenize.generate_tokens(io.StringIO(text).readline):
            if token.type == tokenize.COMMENT:
                row, column = token.start
                lines[row - 1] = lines[row - 1][:column].rstrip()
    except (tokenize.TokenError, IndentationError):
        pass
    return "\n".join(line for line in lines if line.strip())


# ------------------------------------------------- what the tests check


def pairs(node):
    """The (left, right) comparisons in an assert, one per item for a tuple."""
    test = node.test
    if not isinstance(test, ast.Compare) or len(test.ops) != 1 or not isinstance(test.ops[0], ast.Eq):
        return []
    left, right = test.left, test.comparators[0]
    if isinstance(left, (ast.Tuple, ast.List)) and isinstance(right, (ast.Tuple, ast.List)):
        if len(left.elts) == len(right.elts) and len(left.elts) > 1:
            return list(zip(left.elts, right.elts))
    return [(left, right)]


class Scene:
    """One thing a test checks: the helpers it uses, its setup, then an expression."""

    def __init__(self, path, test, key, helpers, setups, ask):
        self.path = path
        self.test = test
        self.key = key
        self.helpers = helpers
        self.setups = setups
        self.setup = setups[0]
        self.ask = ask
        self.spot = "%s::%s" % (path, test)
        self.lines = sum(text.count("\n") + 1 for text in (helpers, self.setup, ask) if text)


class TestFile:
    """One grading file, read for the questions in it."""

    def __init__(self, path, source):
        self.path = path
        self.lines = source.split("\n")
        self.tree = ast.parse(source)
        self.top = {}
        for node in self.tree.body:
            if isinstance(node, (ast.FunctionDef, ast.ClassDef)):
                if not node.name.lower().startswith("test"):
                    self.top[node.name] = node
            elif isinstance(node, ast.Assign):
                for target in node.targets:
                    if isinstance(target, ast.Name):
                        self.top[target.id] = node

    def block(self, node):
        first = min([node.lineno] + [entry.lineno for entry in getattr(node, "decorator_list", [])])
        return without_comments(textwrap.dedent("\n".join(self.lines[first - 1 : node.end_lineno])))

    def segment(self, node):
        rows = [line.encode() for line in self.lines[node.lineno - 1 : node.end_lineno]]
        rows[-1] = rows[-1][: node.end_col_offset]
        rows[0] = rows[0][node.col_offset :]
        return without_comments(textwrap.dedent("\n".join(row.decode() for row in rows)))

    def helpers(self, nodes):
        """Source of the file's own helpers that `nodes` lean on, in file order."""
        wanted, queue = {}, list(nodes)
        while queue:
            for entry in ast.walk(queue.pop()):
                if isinstance(entry, ast.Name) and entry.id in self.top and entry.id not in wanted:
                    wanted[entry.id] = self.top[entry.id]
                    queue.append(self.top[entry.id])
        found = sorted({node.lineno: node for node in wanted.values()}.items())
        return "\n\n".join(self.block(node) for _line, node in found)

    def scenes(self):
        found = []
        for function in self.tree.body:
            if not isinstance(function, ast.FunctionDef) or not function.name.startswith("test"):
                continue
            if function.args.args or function.decorator_list:
                continue
            before, asserted = [], []
            for statement in function.body:
                if isinstance(statement, ast.Expr) and isinstance(statement.value, ast.Constant):
                    continue
                if not isinstance(statement, ast.Assert):
                    before.append(statement)
                    continue
                # Two ways to show the setup: without the earlier asserts, and with
                # the calls they made, for when one of those changed something.
                plain = "\n".join(filter(None, (self.block(node) for node in before)))
                steps = sorted(before + asserted, key=lambda node: node.lineno)
                full = "\n".join(filter(None, (self.segment(node) if node in asserted else self.block(node) for node in steps)))
                asserted += [left for left, _right in pairs(statement) if isinstance(left, ast.Call)]
                if plain.count("\n") >= SCENE_LINES:
                    break
                for index, (left, _right) in enumerate(pairs(statement)):
                    if not any(isinstance(node, (ast.Call, ast.Attribute, ast.Subscript)) for node in ast.walk(left)):
                        continue
                    ask = self.segment(left)
                    helpers = self.helpers(before + [left])
                    if ask and len(ask) <= 160 and ask.count("\n") <= 3 and helpers.count("\n") < HELPER_LINES:
                        found.append(Scene(self.path, function.name, (statement.lineno, index), helpers, [plain, full], ask))
        return found


class _Probe(ast.NodeTransformer):
    """Asserts turned into notes, so a test runs to its end and reports what it saw."""

    def visit_Assert(self, node):
        found = pairs(node)
        if not found:
            return ast.copy_location(ast.Expr(value=node.test), node)
        notes = []
        for index, (left, right) in enumerate(found):
            call = ast.Call(
                func=ast.Name(id="_arena_note", ctx=ast.Load()),
                args=[ast.Constant(node.lineno), ast.Constant(index), left, right],
                keywords=[],
            )
            note = ast.copy_location(ast.Expr(value=call), node)
            ast.fix_missing_locations(note)
            notes.append(note)
        return notes


def probe_code(path, source):
    def build():
        tree = _Probe().visit(ast.parse(source, filename=path))
        ast.fix_missing_locations(tree)
        return compile(tree, path, "exec", dont_inherit=True)

    return _remember(("probe", path, source), build)


# ----------------------------------------------- slightly broken copies

SWAPS = {
    ast.Lt: (ast.LtE, "<", "<="),
    ast.LtE: (ast.Lt, "<=", "<"),
    ast.Gt: (ast.GtE, ">", ">="),
    ast.GtE: (ast.Gt, ">=", ">"),
    ast.Eq: (ast.NotEq, "==", "!="),
    ast.NotEq: (ast.Eq, "!=", "=="),
    ast.Add: (ast.Sub, "+", "-"),
    ast.Sub: (ast.Add, "-", "+"),
    ast.Mult: (ast.FloorDiv, "*", "//"),
    ast.FloorDiv: (ast.Div, "//", "/"),
    ast.Div: (ast.FloorDiv, "/", "//"),
    ast.Mod: (ast.FloorDiv, "%", "//"),
    ast.And: (ast.Or, "and", "or"),
    ast.Or: (ast.And, "or", "and"),
}
BOUNDARIES = (ast.Lt, ast.LtE, ast.Gt, ast.GtE)
CALL_SWAPS = {"min": "max", "max": "min", "any": "all", "all": "any"}
UNWRAPPED = ("sorted", "list", "tuple", "round", "int")


def edits(node):
    """One small mistake at a time: (rank, owner, field, new value, note).

    These are the slips a reader makes: the wrong side of a boundary, a line
    not noticed, a branch that is thought never to run. The lower the rank the
    more natural the slip. The note finishes "you would get this if ...".
    """
    line = getattr(node, "lineno", 0)
    if isinstance(node, ast.Compare) and len(node.ops) == 1 and type(node.ops[0]) in SWAPS:
        swap, was, now = SWAPS[type(node.ops[0])]
        rank = 0 if isinstance(node.ops[0], BOUNDARIES) else 4
        yield rank, node, "ops", [swap()], "`%s` on line %d were `%s`" % (was, line, now)
    if isinstance(node, (ast.BinOp, ast.AugAssign)) and type(node.op) in SWAPS:
        text = isinstance(getattr(node, "left", None), ast.Constant) and isinstance(node.left.value, str)
        if not text:
            swap, was, now = SWAPS[type(node.op)]
            yield 5, node, "op", swap(), "`%s` on line %d were `%s`" % (was, line, now)
    if isinstance(node, ast.BoolOp):
        swap, was, now = SWAPS[type(node.op)]
        yield 3, node, "op", swap(), "`%s` on line %d were `%s`" % (was, line, now)
    if isinstance(node, ast.If):
        if isinstance(node.test, ast.UnaryOp) and isinstance(node.test.op, ast.Not):
            yield 3, node, "test", node.test.operand, "the `not` on line %d were missing" % line
        never = ast.copy_location(ast.Constant(value=False), node.test)
        yield 2, node, "test", never, "the `if` on line %d never matched" % line
    if isinstance(node, ast.Call) and isinstance(node.func, ast.Name) and node.func.id in CALL_SWAPS:
        other = CALL_SWAPS[node.func.id]
        yield 5, node.func, "id", other, "`%s` on line %d were `%s`" % (node.func.id, line, other)
    if isinstance(node, (ast.Return, ast.Assign)) and isinstance(node.value, ast.Call):
        call = node.value
        if isinstance(call.func, ast.Name) and call.func.id in UNWRAPPED and call.args:
            yield 1, node, "value", call.args[0], "line %d had no `%s(...)`" % (line, call.func.id)
    if isinstance(node, ast.Constant) and type(node.value) is int and abs(node.value) <= 3:
        for value in (node.value + 1, node.value - 1):
            yield 6, node, "value", value, "the `%d` on line %d were `%d`" % (node.value, line, value)
    for field in ("body", "orelse"):
        block = getattr(node, field, None)
        if not isinstance(block, list):
            continue
        for index, statement in enumerate(block):
            if not isinstance(statement, ast.stmt) or not _skippable(statement):
                continue
            gone = ast.copy_location(ast.Pass(), statement)
            yield 1, node, field, block[:index] + [gone] + block[index + 1 :], "line %d never ran" % statement.lineno


def _skippable(statement):
    if isinstance(statement, ast.Expr):
        return isinstance(statement.value, ast.Call)
    if isinstance(statement, ast.Assign):
        return all(isinstance(target, (ast.Attribute, ast.Subscript)) for target in statement.targets)
    return isinstance(statement, (ast.AugAssign, ast.Delete, ast.Continue))


def swappable(node):
    """Copies are compiled outside their class, so super() and properties stay out."""
    if any(isinstance(entry, ast.Name) and entry.id in ("super", "__class__") for entry in ast.walk(node)):
        return False
    return all(isinstance(entry, ast.Name) and entry.id in ("staticmethod", "classmethod") for entry in node.decorator_list)


class Lab:
    """The repository, imported once, whose functions can be swapped for broken copies."""

    def __init__(self, root, tests, watch):
        self.root = root
        self.watch = watch
        self.notes = {}
        self.modules = {}
        for path, source in tests.items():
            module = types.ModuleType("_arena_test_" + re.sub(r"\W", "_", path[:-3]))
            module.__file__ = os.path.join(root, path)
            module._arena_note = self._note
            sys.modules[module.__name__] = module
            with quiet():
                exec(probe_code(path, source), module.__dict__)
            self.modules[path] = module

    def _note(self, line, index, value, _expected):
        self.notes.setdefault((line, index), tidy(value))

    def see(self, scene):
        """{(assert line, item): repr} for one run of a test."""
        self.notes = {}
        self.watch.start(budget=LOOP_BUDGET)
        try:
            with quiet():
                getattr(self.modules[scene.path], scene.test)()
        except TooLong:
            return {}
        except BaseException:  # noqa: BLE001 - what it saw before it stopped still counts
            pass
        return self.notes

    def shown(self, scene, answer):
        """Whether the text of the question, run as it stands, gives the answer.

        Picks the shorter setup that does. Without this a reader could be asked
        about a state that some step they were not shown had already changed.
        """
        for setup in scene.setups:
            space = dict(self.modules[scene.path].__dict__)
            self.watch.start(budget=LOOP_BUDGET)
            try:
                with quiet():
                    exec(compile(scene.helpers + "\n" + setup, "<question>", "exec"), space)
                    value = eval(compile("(" + scene.ask + "\n)", "<question>", "eval"), space)
            except BaseException:  # noqa: BLE001 - not a question that stands on its own
                continue
            if tidy(value) == answer:
                scene.setup = setup
                return True
        return False

    def _module(self, path):
        name = path[:-3].replace("/", ".")
        if name.endswith(".__init__"):
            name = name[: -len(".__init__")]
        return sys.modules.get(name) or importlib.import_module(name)

    def copies(self, path, name, node):
        """The function as it is, then broken one way at a time: (callable, line, rank, note)."""
        lone = copy.deepcopy(node)
        lone.decorator_list = []
        lone.returns = None
        for argument in lone.args.posonlyargs + lone.args.args + lone.args.kwonlyargs:
            argument.annotation = None
        tree = ast.Module(body=[lone], type_ignores=[])
        scope = self._module(path).__dict__

        def build():
            space = {}
            exec(compile(tree, path, "exec", dont_inherit=True), scope, space)
            return space[lone.name]

        found = [(build(), 0, -1, "")]
        planned = sorted((edit for entry in ast.walk(lone) for edit in edits(entry)), key=lambda edit: edit[0])
        for rank, owner, field, value, note in planned[:MUTANTS_EACH]:
            was = getattr(owner, field)
            setattr(owner, field, value)
            try:
                found.append((build(), int(re.search(r"line (\d+)", note).group(1)), rank, note))
            except Exception:  # noqa: BLE001 - not every edit is legal Python
                pass
            finally:
                setattr(owner, field, was)
        return found

    def swapped(self, path, name, function, scene):
        """What the test sees with `function` in place of the original."""
        undo = []
        module = self._module(path)
        if "." in name:
            owner_name, attribute = name.split(".")
            owner = module.__dict__[owner_name]
            original = owner.__dict__[attribute]
            if isinstance(original, (staticmethod, classmethod)):
                function = type(original)(function)
            undo.append((type.__setattr__, owner, attribute, original))
            type.__setattr__(owner, attribute, function)
        else:
            original = module.__dict__[name]
            for other in list(sys.modules.values()):
                if not (ws._lives_in(other, self.root)):
                    continue
                for key, value in list(vars(other).items()):
                    if value is original:
                        undo.append((setattr, other, key, value))
                        setattr(other, key, function)
        try:
            return dict(self.see(scene))
        finally:
            for put, owner, key, value in undo:
                put(owner, key, value)


def near(answer):
    """A wrong option for a number or a flag, when broken copies gave only one."""
    if re.fullmatch(r"-?\d+", answer):
        value = int(answer)
        step = max(1, abs(value) // 100)
        return [str(value + step), str(value - step)]
    if answer in ("True", "False"):
        return ["None"]
    return []


def shape(text):
    return re.sub(r"\d+", "0", text)[:1]


def explain(files, tests, targets, count=3, seed=0, focus=None):
    """Up to `count` questions about the functions in `targets`, best first.

    `targets` is [[path, qualified name], ...]. `focus` is {path: [line, ...]},
    the lines worth asking about most: the ones the agent wrote.
    """
    merged = dict(files)
    merged.update(tests)
    nodes = {}
    for path, name in targets:
        try:
            node = functions_in(files.get(path, "")).get(name)
        except SyntaxError:
            node = None
        if node is not None and swappable(node):
            nodes[(path, name)] = node
    if not nodes:
        return []

    focus = {path: set(lines) for path, lines in (focus or {}).items()}
    watched = {}
    for (path, _name), node in nodes.items():
        watched.setdefault(path, []).extend(range(node.lineno, node.end_lineno + 1))

    chooser = random.Random(seed)
    found = []
    with checkout(merged) as root, Watch(watched) as watch:
        ran = {}
        for node_id, ok, _report, hit in run_suite(root, tests, watch):
            if ok:
                ran[base_name(node_id)] = set(hit)
        try:
            lab = Lab(root, tests, watch)
        except BaseException:  # noqa: BLE001 - the repository does not import
            forget(root)
            return []

        pool = [scene for path, source in tests.items() for scene in TestFile(path, source).scenes() if scene.spot in ran]
        pool.sort(key=lambda scene: scene.lines + chooser.random() * 6)
        until = time.perf_counter() + EXPLAIN_SECONDS
        copies, seen, asked = {}, {}, {}

        for scene in pool:
            if len(found) >= count * 4 or time.perf_counter() > until:
                break
            hit = ran[scene.spot]
            touched = [
                key for key, node in nodes.items()
                if any(path == key[0] and node.body[0].lineno <= line <= node.end_lineno for path, line in hit)
            ]
            touched = [key for key in touched if asked.get(key, 0) < 3]
            if not touched:
                continue
            truth = seen.setdefault((scene.spot, None), None) or lab.see(scene)
            seen[(scene.spot, None)] = dict(truth)
            answer = truth.get(scene.key)
            if answer is None or not lab.shown(scene, answer):
                continue
            wrong = {}
            for key in touched:
                if key not in copies:
                    copies[key] = lab.copies(key[0], key[1], nodes[key])
                for index, (function, line, rank, note) in enumerate(copies[key]):
                    if index and (key[0], line) not in hit:
                        continue
                    memory = (scene.spot, key, index)
                    if memory not in seen:
                        seen[memory] = lab.swapped(key[0], key[1], function, scene)
                    got = seen[memory].get(scene.key)
                    if index == 0:
                        if got != answer:
                            break  # the copy does not behave like the original, so ask nothing about it
                        continue
                    if got is None or got == answer:
                        continue
                    option = {"text": got, "path": key[0], "name": key[1], "line": line, "note": note, "rank": rank}
                    if got not in wrong or rank < wrong[got]["rank"]:
                        wrong[got] = option
            if wrong:
                found.append((scene, answer, list(wrong.values())))
                for key in {(option["path"], option["name"]) for option in wrong.values()}:
                    asked[key] = asked.get(key, 0) + 1

        # Once more at the end: an answer that drifted leaned on leftover state.
        found = [entry for entry in found if lab.see(entry[0]).get(entry[0].key) == entry[1]]
        forget(root)

    questions = []
    for scene, answer, options in found:
        chooser.shuffle(options)
        options.sort(key=lambda entry: (entry["line"] not in focus.get(entry["path"], ()), shape(entry["text"]) != shape(answer), entry["rank"]))
        lead = options[0]
        # One option per line first, so the three do not all test the same spot.
        lines, first, rest = set(), [], []
        for option in options:
            (rest if option["line"] in lines else first).append(option)
            lines.add(option["line"])
        picked = (first + rest)[:3]
        for text in near(answer) if len(picked) < 2 else []:
            if len(picked) < 2 and text != picked[0]["text"]:
                picked.append({"text": text, "path": "", "name": "", "line": 0, "note": "", "rank": 9})
        if len(picked) < 2:
            continue
        node = nodes[(lead["path"], lead["name"])]
        plain = answer in ("None", "True", "False", "[]", "{}", "''", "0")
        questions.append(
            {
                "path": lead["path"],
                "name": lead["name"],
                "line": node.lineno,
                "end": node.end_lineno,
                "test": scene.spot,
                "helpers": scene.helpers,
                "setup": scene.setup,
                "ask": scene.ask,
                "answer": answer,
                "wrong": [{key: option[key] for key in ("text", "path", "line", "note")} for option in picked],
                "score": 30 * sum(1 for option in picked if option["line"])
                + 12 * sum(1 for option in picked if option["line"] in focus.get(option["path"], ()))
                - 2 * scene.lines
                - (25 if plain else 0),
            }
        )

    # One question per function and per test before any repeats, best first.
    questions.sort(key=lambda entry: -entry["score"])
    chosen, functions, used = [], set(), set()
    for strict in (True, False):
        for question in questions:
            if len(chosen) >= count or question in chosen or question["test"] in used:
                continue
            if strict and question["name"] in functions:
                continue
            chosen.append(question)
            functions.add(question["name"])
            used.add(question["test"])
    return chosen


def explain_json(payload):
    request = json.loads(payload)
    return json.dumps(
        explain(
            request["files"],
            request["tests"],
            [tuple(entry) for entry in request["targets"]],
            request.get("count", 3),
            request.get("seed", 0),
            request.get("focus"),
        )
    )


# ----------------------------------------------------------------- proving


def prove(files, setup, call):
    """What `call` gives after `setup`, as text: a repr, or "raises KeyError".

    Shows a bug instead of describing it: the same line is run on the code as
    proposed and on the code as fixed, and the two answers differ.
    """
    with checkout(files) as root, Watch() as watch:
        watch.start(budget=LOOP_BUDGET * 10)
        space = {"__name__": "__proof__"}
        try:
            with quiet():
                exec(compile(setup, "<proof>", "exec"), space)
                value = eval(compile("(" + call + "\n)", "<proof>", "eval"), space)
                return repr(value)
        except TooLong:
            return "never returns"
        except BaseException as error:  # noqa: BLE001 - the error is the answer
            return "raises %s" % type(error).__name__
        finally:
            forget(root)


def prove_json(payload):
    request = json.loads(payload)
    return json.dumps(prove(request["files"], request.get("setup", ""), request["call"]))
