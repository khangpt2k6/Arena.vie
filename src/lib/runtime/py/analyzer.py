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


def _base_names(class_node):
    names = []
    for base in class_node.bases:
        if isinstance(base, ast.Name):
            names.append(base.id)
        elif isinstance(base, ast.Attribute):
            names.append(base.attr)
    return names


def _count_type_checks(func_node):
    count = 0
    for node in ast.walk(func_node):
        if isinstance(node, ast.Call) and isinstance(node.func, ast.Name):
            if node.func.id in ("isinstance", "type"):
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
    label = "{}.{}".format(class_name, method.name)

    if method_lines > LONG_METHOD_LINES:
        _add(
            issues,
            "medium",
            "long-method",
            "{} dai {} dong".format(label, method_lines),
            "Tach thanh vai ham nho co ten noi ro y dinh.",
            method.lineno,
        )

    params = [a.arg for a in method.args.args if a.arg not in ("self", "cls")]
    params += [a.arg for a in method.args.kwonlyargs]
    if len(params) > MAX_PARAMS:
        _add(
            issues,
            "medium",
            "too-many-params",
            "{} nhan {} tham so".format(label, len(params)),
            "Gom cac tham so di chung thanh mot object tham so.",
            method.lineno,
        )

    depth = _nesting_depth(method)
    if depth > MAX_NESTING:
        _add(
            issues,
            "medium",
            "deep-nesting",
            "{} long {} tang".format(label, depth),
            "Dung return som hoac tach ham de lam phang luong dieu khien.",
            method.lineno,
        )

    if _count_type_checks(method) >= TYPE_CHECK_BRANCHES:
        _add(
            issues,
            "high",
            "type-switch",
            "{} re nhanh theo kieu du lieu".format(label),
            "Day la cho nen dung da hinh thay cho mot chuoi isinstance.",
            method.lineno,
        )

    if _has_mutable_default(method):
        _add(
            issues,
            "high",
            "mutable-default",
            "{} co tham so mac dinh kha bien".format(label),
            "List hay dict mac dinh bi chia se giua moi lan goi. Dung None.",
            method.lineno,
        )


def _review_class(issues, node):
    methods = [m for m in node.body if isinstance(m, FUNCTION_NODES)]
    attributes = sorted(_self_attributes(node))
    private_attributes = [a for a in attributes if a.startswith("_")]
    lines = _node_lines(node)

    if len(methods) > GOD_CLASS_METHODS or lines > GOD_CLASS_LINES:
        _add(
            issues,
            "high",
            "god-class",
            "Class {} dang gom qua nhieu viec".format(node.name),
            "{} method va {} dong. Tach bot trach nhiem sang class rieng.".format(
                len(methods), lines
            ),
            node.lineno,
        )

    if len(attributes) > MAX_ATTRIBUTES:
        _add(
            issues,
            "medium",
            "too-many-attributes",
            "Class {} giu {} thuoc tinh".format(node.name, len(attributes)),
            "Nhom cac thuoc tinh lien quan lai thanh mot value object.",
            node.lineno,
        )

    real_methods = [m for m in methods if m.name not in ("__init__", "__repr__")]
    if methods and not real_methods and attributes:
        _add(
            issues,
            "medium",
            "anemic-class",
            "Class {} chi chua du lieu".format(node.name),
            "Chuyen phan logic dang xu ly du lieu nay vao trong class.",
            node.lineno,
        )

    if attributes and not private_attributes:
        _add(
            issues,
            "low",
            "encapsulation",
            "Class {} phoi bay toan bo trang thai".format(node.name),
            "Dat tien to gach duoi cho truong noi bo de ro ranh gioi.",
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
    }


def analyze(source):
    try:
        tree = ast.parse(source)
    except SyntaxError as exc:
        return json.dumps(
            {
                "ok": False,
                "error": "Loi cu phap dong {}: {}".format(exc.lineno or 0, exc.msg),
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
                "Chuoi ke thua sau {} tang tinh tu {}".format(depth, name),
                "Uu tien composition thay vi keo dai chuoi ke thua.",
                1,
            )

    for node in ast.walk(tree):
        if isinstance(node, ast.Global):
            _add(
                issues,
                "high",
                "global-state",
                "Co dung tu khoa global",
                "Trang thai toan cuc pha vo dong goi. Giu state ben trong instance.",
                node.lineno,
            )
            break

    if not class_nodes:
        _add(
            issues,
            "high",
            "no-class",
            "Bai nay cham thiet ke huong doi tuong",
            "Loi giai hien chua co class nao. Hay mo hinh hoa bang doi tuong truoc.",
            1,
        )

    if class_nodes and len(module_functions) > 3:
        _add(
            issues,
            "low",
            "loose-functions",
            "Co {} ham roi o cap module".format(len(module_functions)),
            "Nhung ham nay nhieu kha nang thuoc ve mot class nao do.",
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
