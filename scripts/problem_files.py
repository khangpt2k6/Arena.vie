"""Find a problem's source files in whichever language it ships.

A problem ships Python, JavaScript, or both. Its files sit next to the
metadata as <slug>.starter.py / .runner.py / .reference.py and the same with
.js. Python wins when both exist, because expected outputs are generated from
the Python reference and every Python-only analysis reads it.

The check scripts import this so a problem that ships only JavaScript is
read in its own language instead of crashing on a missing .py file.
"""

import json
import os

EXTENSIONS = (("python", ".py"), ("javascript", ".js"))


def path_of(folder, slug, kind, language):
    ext = dict(EXTENSIONS)[language]
    return os.path.join(folder, "{}.{}{}".format(slug, kind, ext))


def languages(folder, slug):
    """Every language this problem ships a reference for, Python first."""
    return [
        language
        for language, _ in EXTENSIONS
        if os.path.exists(path_of(folder, slug, "reference", language))
    ]


def ships_python(folder, slug):
    return os.path.exists(path_of(folder, slug, "reference", "python"))


def leetcode_spec(folder, slug):
    """The parsed <slug>.leetcode.json of a LeetCode format problem, or None.

    Such a problem has no runner files: src/problems/leetcode.ts generates
    them from this spec, one per level.
    """
    path = os.path.join(folder, slug + ".leetcode.json")
    if not os.path.exists(path):
        return None
    with open(path, encoding="utf-8") as handle:
        return json.load(handle)


def level_spec(spec, level):
    """The spec entry a level runs. A level past the end reuses the last one."""
    levels = spec["levels"]
    return levels[min(max(level, 1), len(levels)) - 1]


def design_ops(test_input):
    """The operation names of a design case: its first line, parsed."""
    first = [line for line in test_input.splitlines() if line.strip()][0]
    return json.loads(first)


def source(folder, slug, kind, language=None):
    """(language, text) for one file, Python first. ("", "") when none exists.

    `kind` is "starter", "runner" or "reference". Passing `language` asks for
    that language only.
    """
    wanted = [language] if language else [name for name, _ in EXTENSIONS]
    for name in wanted:
        path = path_of(folder, slug, kind, name)
        if os.path.exists(path):
            with open(path, encoding="utf-8") as handle:
                return name, handle.read()
    return "", ""
