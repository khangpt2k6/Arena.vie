"""Editor diagnostics: the underline under a mistake, before anyone hits Run.

Standard library only, so linting downloads nothing the runtime has not
already. The checks follow what Pylance shows in VS Code with its defaults,
because that is the editor most candidates have in their fingers:

- a syntax error, red, where the compiler points
- a syntax warning (`is` against a literal, a bad escape), yellow
- a method whose first parameter is not `self`, red
- a name that resolves to nothing, yellow: a typo, or `self` in a method
  that never took it
- `self.x` read in a class that never sets `x` anywhere, yellow

Scoping comes from Python's own symbol table, so a name counts as defined by
the interpreter's rules rather than an approximation of them.
"""

import ast
import builtins
import json
import symtable
import warnings

ERROR = "error"
WARNING = "warning"

# Present in every module at run time without being assigned.
_KNOWN = set(dir(builtins)) | {
    "__name__",
    "__file__",
    "__doc__",
    "__builtins__",
    "__spec__",
    "__loader__",
    "__package__",
    "__annotations__",
    "__class__",
}

_SCOPES = (ast.FunctionDef, ast.AsyncFunctionDef, ast.Lambda, ast.ClassDef,
           ast.GeneratorExp, ast.ListComp, ast.SetComp, ast.DictComp)
_COMPREHENSION_NAMES = {
    ast.GeneratorExp: "genexpr",
    ast.ListComp: "listcomp",
    ast.SetComp: "setcomp",
    ast.DictComp: "dictcomp",
}
# Decorators that leave a method taking self. Anything else might rewrite the
# signature, so the self check stays quiet rather than guess.
_PLAIN_DECORATORS = {"property", "cached_property", "abstractmethod", "override",
                     "setter", "getter", "deleter"}
# Called on the class, not an instance, without being marked as such.
_IMPLICIT_CLASS_METHODS = {"__new__", "__init_subclass__", "__class_getitem__"}


def set_prelude(source):
    """Treat what the LeetCode prelude imports as defined everywhere.

    Only the LeetCode runners run it, but an underline under `List` in an
    OOP problem costs less than one under `List` in a problem where it works.
    """
    namespace = {}
    exec(source, namespace)
    _KNOWN.update(namespace)


def lint(source):
    out = []
    with warnings.catch_warnings(record=True) as caught:
        warnings.simplefilter("always")
        try:
            tree = ast.parse(source)
            compile(tree, "<editor>", "exec")
        except SyntaxError as exc:
            out.append(_syntax(source, exc))
            return json.dumps(out)
    lines = source.split("\n")
    for warning in caught:
        if issubclass(warning.category, SyntaxWarning) and warning.lineno:
            text = lines[warning.lineno - 1] if warning.lineno <= len(lines) else ""
            out.append(_mark(WARNING, str(warning.message), warning.lineno, 1,
                             warning.lineno, _utf16(text) + 1))

    table = symtable.symtable(source, "<editor>", "exec")
    _Scopes(lines, table, out).visit_module(tree)
    _check_methods(lines, tree, out)
    _check_attributes(lines, tree, out)
    return json.dumps(out)


def _syntax(source, exc):
    lines = source.split("\n")
    line = min(max(exc.lineno or 1, 1), len(lines))
    text = lines[line - 1]
    # The offset is already in characters, 1-based, and may sit one past the
    # end when the line simply stopped too early.
    start = min(max(exc.offset or 1, 1), len(text) + 1)
    end_line = exc.end_lineno or line
    end = exc.end_offset or 0
    if end_line != line or end <= start:
        end_line, end = line, _word_end(text, start)
    prefix = _utf16(text[:start - 1]) + 1
    end_col = _utf16(lines[end_line - 1][:end - 1]) + 1 if end_line <= len(lines) else prefix + 1
    message = exc.msg[0].upper() + exc.msg[1:] if exc.msg else "Invalid syntax"
    return _mark(ERROR, message, line, prefix, end_line, max(end_col, prefix + 1))


def _word_end(text, start):
    """One past the token starting at a 1-based column, or the line's end."""
    index = start - 1
    while index < len(text) and (text[index].isalnum() or text[index] == "_"):
        index += 1
    return max(index + 1, start + 1)


def _utf16(text):
    # Monaco counts columns in UTF-16 code units.
    return len(text.encode("utf-16-le")) // 2


def _column(lines, lineno, byte_offset):
    # ast offsets are UTF-8 bytes, so a Vietnamese comment earlier on the
    # line would otherwise push the underline off its word.
    text = lines[lineno - 1].encode("utf-8")[:byte_offset].decode("utf-8", "replace")
    return _utf16(text) + 1


def _mark(severity, message, line, column, end_line, end_column):
    return {
        "severity": severity,
        "message": message,
        "line": line,
        "column": column,
        "endLine": end_line,
        "endColumn": end_column,
    }


def _mark_node(lines, node, severity, message, out):
    out.append(_mark(
        severity,
        message,
        node.lineno,
        _column(lines, node.lineno, node.col_offset),
        node.end_lineno,
        _column(lines, node.end_lineno, node.end_col_offset),
    ))


def _name_of(node):
    if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
        return node.name
    if isinstance(node, ast.Lambda):
        return "lambda"
    return _COMPREHENSION_NAMES.get(type(node))


class _Scopes:
    """Walks the tree beside the symbol table, one scope at a time.

    The symbol table knows which names are undefined in each scope but not
    where they are written; the tree knows where but not which scope a name
    resolves in. Child tables are matched to tree nodes by name and line,
    in order, which is how both are laid out. A list comprehension is inlined
    since 3.12 and has no table of its own, so it is walked as part of its
    parent.
    """

    def __init__(self, lines, top, out):
        self.lines = lines
        self.out = out
        self.top = top
        self.tables = {}
        self._index(top)
        self.defined = self._module_names(top)
        self.star = False

    def _index(self, table):
        for child in table.get_children():
            self.tables.setdefault((child.get_name(), child.get_lineno()), []).append(child)
            self._index(child)

    def _module_names(self, top):
        names = set()
        for symbol in top.get_symbols():
            if symbol.is_assigned() or symbol.is_imported() or symbol.is_namespace():
                names.add(symbol.get_name())
        stack = list(top.get_children())
        while stack:
            table = stack.pop()
            for symbol in table.get_symbols():
                if symbol.is_declared_global() and symbol.is_assigned():
                    names.add(symbol.get_name())
            stack.extend(table.get_children())
        return names

    def _undefined(self, table):
        names = set()
        module = table.get_type() == "module"
        for symbol in table.get_symbols():
            name = symbol.get_name()
            if not symbol.is_referenced() or name in self.defined or name in _KNOWN:
                continue
            if module:
                names.add(name)
            # The bound check is for CPython's symtable.py, which spots the
            # module table by its name being "top", so in a method called
            # `top` every parameter reads as global.
            elif symbol.is_global() and not _bound(symbol):
                names.add(name)
        return names

    def visit_module(self, tree):
        for node in ast.walk(tree):
            if isinstance(node, ast.ImportFrom) and any(a.name == "*" for a in node.names):
                # Anything at all could have come in with it.
                return
        self._walk(tree.body, self.top, self._undefined(self.top))

    def _walk(self, nodes, table, undefined):
        for node in nodes:
            self._node(node, table, undefined)

    def _node(self, node, table, undefined):
        if node is None:
            return
        if isinstance(node, list):
            self._walk(node, table, undefined)
            return
        if isinstance(node, ast.Name):
            if node.id in undefined and isinstance(node.ctx, (ast.Load, ast.Del)):
                self._report(node, table)
            return
        if isinstance(node, _SCOPES):
            key = (_name_of(node), node.lineno)
            queue = self.tables.get(key)
            if queue:
                self._enter(node, table, undefined, queue.pop(0))
                return
        for child in ast.iter_child_nodes(node):
            self._node(child, table, undefined)

    def _enter(self, node, outer, outer_undefined, inner):
        """Split a scope node into what its parent evaluates and what it owns."""
        inner_undefined = self._undefined(inner)
        here = lambda part: self._node(part, outer, outer_undefined)  # noqa: E731
        there = lambda part: self._node(part, inner, inner_undefined)  # noqa: E731

        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.Lambda)):
            args = node.args
            here(args.defaults)
            here([d for d in args.kw_defaults if d is not None])
            if not isinstance(node, ast.Lambda):
                here(node.decorator_list)
                for arg in args.posonlyargs + args.args + args.kwonlyargs + [args.vararg, args.kwarg]:
                    if arg is not None:
                        here(arg.annotation)
                here(node.returns)
                there(node.body)
            else:
                there(node.body)
        elif isinstance(node, ast.ClassDef):
            here(node.decorator_list)
            here(node.bases)
            here([k.value for k in node.keywords])
            there(node.body)
        else:
            first, *rest = node.generators
            # The first iterable is evaluated outside, everything else inside.
            here(first.iter)
            there(first.target)
            there(first.ifs)
            for generator in rest:
                there(generator.target)
                there(generator.iter)
                there(generator.ifs)
            if isinstance(node, ast.DictComp):
                there(node.key)
                there(node.value)
            else:
                there(node.elt)

    def _report(self, node, table):
        message = f'"{node.id}" is not defined'
        if node.id == "self":
            message += ". A method takes self as its first parameter"
            if table.get_type() != "function":
                message += ", and self only exists inside one"
        _mark_node(self.lines, node, WARNING, message, self.out)


def _bound(symbol):
    return symbol.is_parameter() or symbol.is_assigned() or symbol.is_imported() or symbol.is_namespace()


def _decorator_name(node):
    if isinstance(node, ast.Call):
        node = node.func
    if isinstance(node, ast.Attribute):
        return node.attr
    if isinstance(node, ast.Name):
        return node.id
    return None


def _check_methods(lines, tree, out):
    for cls in ast.walk(tree):
        if not isinstance(cls, ast.ClassDef):
            continue
        for method in cls.body:
            if not isinstance(method, (ast.FunctionDef, ast.AsyncFunctionDef)):
                continue
            decorators = {_decorator_name(d) for d in method.decorator_list}
            if "staticmethod" in decorators:
                continue
            positional = method.args.posonlyargs + method.args.args
            first = positional[0] if positional else None
            is_class = "classmethod" in decorators or method.name in _IMPLICIT_CLASS_METHODS
            if first is None:
                if method.args.vararg is not None:
                    continue
                expected = "cls" if is_class else "self"
                kind = "Class" if is_class else "Instance"
                _mark_def_name(lines, method, f'{kind} methods should take a "{expected}" parameter', out)
                continue
            if is_class or not decorators <= _PLAIN_DECORATORS:
                continue
            if first.arg == "self" or first.arg.startswith("_") or first.arg in ("cls", "mcs", "mcls", "metacls"):
                continue
            _mark_node(lines, first, ERROR,
                       f'Instance methods should take a "self" parameter, not "{first.arg}"', out)


def _mark_def_name(lines, method, message, out):
    """Underline a method's name. The tree only has the `def` keyword's place."""
    text = lines[method.lineno - 1]
    start = text.find(method.name, len(text) - len(text.lstrip()))
    column = _utf16(text[:max(start, 0)]) + 1
    out.append(_mark(ERROR, message, method.lineno, column, method.lineno,
                     column + _utf16(method.name)))


def _check_attributes(lines, tree, out):
    """`self.x` read in a class that never sets `x`.

    Only for a class whose whole ancestry is in the file, with no dynamic
    attribute hooks, and only for names nothing in the file ever assigns on
    anything: `node.next = ...` written from outside the class still counts.
    """
    classes = {node.name: node for node in ast.walk(tree) if isinstance(node, ast.ClassDef)}
    assigned_anywhere = set()
    dynamic = False
    for node in ast.walk(tree):
        if isinstance(node, ast.Attribute) and isinstance(node.ctx, (ast.Store, ast.Del)):
            assigned_anywhere.add(node.attr)
        elif isinstance(node, ast.Call) and isinstance(node.func, ast.Name) and node.func.id in ("setattr", "vars"):
            dynamic = True
        elif isinstance(node, ast.Attribute) and node.attr == "__dict__":
            dynamic = True
    if dynamic:
        return

    def members(cls, seen):
        if cls.name in seen:
            return None
        seen.add(cls.name)
        # A metaclass or a decorator can add anything. A dataclass only adds
        # what its body already names.
        if cls.keywords or any(_decorator_name(d) != "dataclass" for d in cls.decorator_list):
            return None
        names = _class_body_names(cls)
        for base in cls.bases:
            if isinstance(base, ast.Name) and base.id == "object":
                continue
            if not isinstance(base, ast.Name) or base.id not in classes:
                return None
            inherited = members(classes[base.id], seen)
            if inherited is None:
                return None
            names |= inherited
        if names & {"__getattr__", "__getattribute__", "__slots__"}:
            return None
        return names

    for cls in classes.values():
        known = members(cls, set())
        if known is None:
            continue
        for method in cls.body:
            if not isinstance(method, (ast.FunctionDef, ast.AsyncFunctionDef)):
                continue
            positional = method.args.posonlyargs + method.args.args
            if not positional or positional[0].arg != "self":
                continue
            for node in ast.walk(method):
                if (
                    isinstance(node, ast.Attribute)
                    and isinstance(node.ctx, ast.Load)
                    and isinstance(node.value, ast.Name)
                    and node.value.id == "self"
                    and not (node.attr.startswith("__") and node.attr.endswith("__"))
                    and node.attr not in known
                    and node.attr not in assigned_anywhere
                ):
                    line = node.end_lineno
                    end = _column(lines, line, node.end_col_offset)
                    out.append(_mark(
                        WARNING,
                        f'Cannot access attribute "{node.attr}" for class "{cls.name}". '
                        f'Nothing sets self.{node.attr}',
                        line,
                        end - _utf16(node.attr),
                        line,
                        end,
                    ))


def _class_body_names(cls):
    names = set()
    for node in cls.body:
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            names.add(node.name)
        elif isinstance(node, ast.Assign):
            for target in node.targets:
                for leaf in ast.walk(target):
                    if isinstance(leaf, ast.Name):
                        names.add(leaf.id)
        elif isinstance(node, (ast.AnnAssign, ast.AugAssign)) and isinstance(node.target, ast.Name):
            names.add(node.target.id)
        else:
            # Names bound under an if or a try in the class body.
            for leaf in ast.walk(node):
                if isinstance(leaf, ast.Name) and isinstance(leaf.ctx, ast.Store):
                    names.add(leaf.id)
                elif isinstance(leaf, (ast.FunctionDef, ast.AsyncFunctionDef)):
                    names.add(leaf.name)
    return names
