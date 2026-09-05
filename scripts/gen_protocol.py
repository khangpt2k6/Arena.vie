"""Describe each problem's command script in terms of real method calls.

The command language is an artifact of the judge. On its own a line like
`Keys` and an output like `keys a,b` say nothing about what you must implement
or what it returns. This reads the runner to find which method each command
calls, reads the starter for that method's signature, and pairs both with a
real example line, so the console can show the mapping instead of hiding it.

    py scripts/gen_protocol.py
"""

import ast
import json
import os

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "problems")
GENERATED = os.path.join(ROOT, "protocols.generated.ts")


def literal_commands(test):
    """Command names compared in this if or elif test."""
    names = []
    if isinstance(test, ast.Compare) and isinstance(test.left, ast.Name):
        if test.left.id == "_cmd":
            for comparator in test.comparators:
                if isinstance(comparator, ast.Constant) and isinstance(comparator.value, str):
                    names.append(comparator.value)
                elif isinstance(comparator, (ast.Tuple, ast.List)):
                    for item in comparator.elts:
                        if isinstance(item, ast.Constant):
                            names.append(item.value)
    return names


def describe_call(node):
    """(kind, name) for a constructor or a method call, else None."""
    if not isinstance(node, ast.Call):
        return None
    if isinstance(node.func, ast.Attribute):
        return ("method", node.func.attr)
    if isinstance(node.func, ast.Name):
        name = node.func.id
        if name and name[0].isupper():
            return ("constructor", name)
    return None


SKIP = {"int", "float", "str", "bool", "len", "list", "dict", "set", "sorted", "repr", "emit"}


def calls_in(branch):
    found = []
    for node in ast.walk(branch):
        described = describe_call(node)
        if described is None:
            continue
        kind, name = described
        if name in SKIP:
            continue
        if (kind, name) not in found:
            found.append((kind, name))
    return found


def runner_commands(source):
    tree = ast.parse(source)
    mapping = []
    for node in ast.walk(tree):
        if not isinstance(node, ast.If):
            continue
        names = literal_commands(node.test)
        if not names:
            continue
        # Only this branch's body, not the elif chain hanging off orelse.
        found = []
        for statement in node.body:
            for entry in calls_in(statement):
                if entry not in found:
                    found.append(entry)
        for name in names:
            mapping.append({"command": name, "calls": found})
    return mapping


def signature(function):
    parts = []
    for arg in function.args.args:
        if arg.arg in ("self", "cls"):
            continue
        if arg.annotation is not None:
            parts.append("{}: {}".format(arg.arg, ast.unparse(arg.annotation)))
        else:
            parts.append(arg.arg)
    returns = ast.unparse(function.returns) if function.returns is not None else None
    return "({})".format(", ".join(parts)), returns


def starter_signatures(source):
    tree = ast.parse(source)
    found = {}
    for node in ast.walk(tree):
        if isinstance(node, ast.ClassDef):
            for item in node.body:
                if isinstance(item, (ast.FunctionDef, ast.AsyncFunctionDef)):
                    args, returns = signature(item)
                    key = node.name if item.name == "__init__" else item.name
                    found[key] = {"args": args, "returns": returns}
        elif isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            if node.name not in found and not node.name.startswith("_"):
                args, returns = signature(node)
                found[node.name] = {"args": args, "returns": returns}
    return found


def examples(tests):
    """One real command line and its output, per command name."""
    found = {}
    for test in tests:
        for step in test.get("steps", []):
            name = step["cmd"].split()[0] if step["cmd"].split() else ""
            if not name or name in found:
                continue
            found[name] = {"line": step["cmd"], "out": step["out"]}
    return found


def build(folder, slug):
    runner = open(os.path.join(folder, slug + ".runner.py"), encoding="utf-8").read()
    starter = open(os.path.join(folder, slug + ".starter.py"), encoding="utf-8").read()
    tests = json.load(open(os.path.join(folder, slug + ".tests.json"), encoding="utf-8"))

    signatures = starter_signatures(starter)
    sample = examples(tests)

    rows = []
    for entry in runner_commands(runner):
        name = entry["command"]
        target = None
        for kind, called in entry["calls"]:
            if called in signatures:
                target = (kind, called)
                break
        if target is None and entry["calls"]:
            target = entry["calls"][0]

        row = {"command": name}
        if name in sample:
            row["example"] = sample[name]["line"]
            row["output"] = sample[name]["out"]
        if target:
            kind, called = target
            info = signatures.get(called, {})
            row["call"] = called + (info.get("args") or "(...)")
            row["kind"] = kind
            if info.get("returns"):
                row["returns"] = info["returns"]
        rows.append(row)
    return rows


def main():
    protocols = {}
    for folder, _dirs, files in os.walk(ROOT):
        for name in sorted(files):
            if not name.endswith(".tests.json"):
                continue
            slug = name[: -len(".tests.json")]
            rows = build(folder, slug)
            protocols[slug] = rows
            described = sum(1 for row in rows if "call" in row)
            print("{:<34} {}/{} commands mapped".format(slug, described, len(rows)))

    lines = [
        "// Generated by scripts/gen_protocol.py. Do not edit by hand.",
        "",
        "export interface ProtocolRow {",
        "  command: string",
        "  call?: string",
        "  kind?: 'method' | 'constructor'",
        "  returns?: string",
        "  example?: string",
        "  output?: string[]",
        "}",
        "",
        "export const PROTOCOLS: Record<string, ProtocolRow[]> = "
        + json.dumps(protocols, indent=2, ensure_ascii=False),
        "",
    ]
    with open(GENERATED, "w", encoding="utf-8") as handle:
        handle.write("\n".join(lines))
    print("\nwrote", os.path.relpath(GENERATED))


main()
