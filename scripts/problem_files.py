"""Find a problem's source files in whichever language it ships.

A problem ships Python, JavaScript, or both. Its files sit next to the
metadata as <slug>.starter.py / .runner.py / .reference.py and the same with
.js. Python wins when both exist, because expected outputs are generated from
the Python reference and every Python-only analysis reads it.

The check scripts import this so a problem that ships only JavaScript is
read in its own language instead of crashing on a missing .py file.
"""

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
