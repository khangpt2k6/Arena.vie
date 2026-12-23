"""Check that a tiered problem's level 1 tests never need level 4 behaviour.

Levels are cumulative, so a partial solution and a complete solution have to
agree on every test at or below the level that partial solution implements.
The way to guarantee that is to keep later behaviour out of earlier tests.

Rules are per problem and live in RULES below: a phrase that must not appear
in the expected output at or below a level, and a phrase that must appear
somewhere at that level so the level is actually exercised.

    py scripts/check_levels.py
"""

import ast
import re
import os
import sys

from problem_tests import discover, read_tests

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "problems")

RULES = {
    "document-editor": {
        "forbidden": {
            1: ["select [", "copy [", "cut [", "paste [", "undo [", "redo [", "create ", "switch "],
            2: ["undo [", "redo [", "create ", "switch "],
            3: ["create ", "switch "],
        },
        "required": {2: "select [", 3: "undo [", 4: "switch "},
    },
    "overheat-controller": {
        "forbidden": {1: ["cooling", "shutdown"], 2: ["shutdown"]},
        "required": {2: "cooling", 3: "shutdown"},
    },
    "file-hosting-service": {
        "forbidden": {},
        "required": {},
    },
    "banking-system": {
        "forbidden": {1: ["top "], 2: ["IN_PROGRESS", "CASHBACK"], 3: ["merge ", "balance "]},
        "required": {2: "top ", 3: "IN_PROGRESS", 4: "merge "},
    },
    "gemini-wallet-ledger": {
        "forbidden": {
            1: ["txid conflict", "hold ", "settle ", "release ", "available "],
            2: ["hold ", "settle ", "release ", "available "],
        },
        "required": {2: "txid conflict", 3: "available "},
    },
    "traffic-light-intersection": {
        "forbidden": {
            1: ["request ", "pending ", "arrive ", "waiting ", "press ", "walk"],
            2: ["arrive ", "waiting ", "press ", "walk"],
            3: ["press ", "walk"],
        },
        "required": {2: "request ", 3: "arrive ", 4: "walk"},
    },
    "in-memory-database": {
        "forbidden": {1: ["scan"], 3: ["backup ", "restore "]},
        "required": {2: "scan ", 4: "restore "},
    },
    "build-scheduler": {
        "forbidden": {
            1: ["blocked", "backoff", "retry ", "fail ", "failed", "skipped",
                "ready ", "require ", "flaky ", "attempts ", "policy ", "plan "],
            2: ["backoff", "retry ", "fail ", "failed", "skipped",
                "flaky ", "attempts ", "policy ", "plan "],
            3: ["policy ", "plan "],
        },
        "required": {2: "blocked", 3: "retry ", 4: "policy "},
    },
    # LeetCode format: each level calls its own method, so the levels are kept
    # apart by input shape. Only decode's input has brackets.
    "gemini-expand-string": {
        "forbidden": {},
        "required": {},
        "input_forbidden": {2: ["["]},
        "input_required": {3: "["},
    },
    "gemini-currency-converter": {
        "forbidden": {1: ["convert ", "best ", " via "], 2: ["best ", " via "]},
        "required": {2: "convert ", 3: "best "},
    },
    # LeetCode format: level 3 is the design level, the only one whose input
    # is an operations line, and the only one that ever appends a chunk.
    "hubspot-frequent-substring": {
        "forbidden": {},
        "required": {},
        "input_forbidden": {2: ['"SubstringStream"', '"add"']},
        "input_required": {3: '"add"'},
    },
    "js-add-commas": {
        "forbidden": {1: ["sep ", "enum ", "desc ", "fmt "], 2: ["fmt "]},
        "required": {2: "enum ", 3: "fmt "},
    },
    "js-tagged-logger": {
        "forbidden": {
            1: ["tagged ", "console.info", "console.warn", "console.error",
                "new ", "plain ", "proto ", "throws ", "bound ", "listeners "],
            2: ["new ", "plain ", "proto ", "throws ", "bound ", "listeners "],
            3: ["throws ", "bound ", "listeners "],
        },
        "required": {2: "tagged ", 3: "proto ", 4: "bound "},
    },
    # Level 1 is numbers only, so a key built with join is still correct there.
    "js-memoize": {
        "forbidden": {
            1: ["method ", "throws ", "obj ", "mutate ", "clear", " max=", "perf "],
            2: ["clear", " max=", "perf "],
        },
        "required": {2: "method ", 3: "clear"},
        "input_forbidden": {1: ['"', "@", "null", "undefined", "NaN", "true", "false"]},
        "input_required": {2: '"'},
    },
    # Level 2 adds no output of its own, only new kinds of input line, so the
    # rule is on the input: no option field and no CANCEL before level 2.
    "gemini-matching-engine": {
        "forbidden": {},
        "required": {},
        "input_forbidden": {1: [" IOC", " FOK", " MOC", "CANCEL "]},
        "input_required": {2: "CANCEL "},
    },
    "gemini-portfolio-pnl": {
        "forbidden": {1: ["ERROR insufficient"]},
        "required": {2: "ERROR insufficient"},
        "input_forbidden": {
            1: ["POSITION ", "PNL ", "AVGCOST ", "FEE ", "Perf 2", "Perf 3"],
            2: ["AVGCOST ", "FEE ", "Perf 3"],
        },
        "input_required": {2: "PNL ", 3: "FEE "},
    },
    "js-function-wrappers": {
        "forbidden": {
            1: ["wrap ", "timed ", "before ", "after ", "report ", "advance "],
            2: ["advance ", "cancel"],
        },
        "required": {2: "report ", 3: "advance "},
        "input_forbidden": {1: ["Wrap", "Timed", "Debounce", "Throttle"], 2: ["Debounce", "Throttle"]},
        "input_required": {2: "Wrap", 3: "Throttle"},
    },
    "js-promise-all": {
        "forbidden": {1: ["allSettled", " any ", "mapLimit", "start "], 2: ["mapLimit", "start "]},
        "required": {2: " any ", 3: "mapLimit"},
    },
    "js-bind-call-apply": {
        "forbidden": {1: ["bind ", "new "], 2: ["new "]},
        "required": {2: "bind ", 3: "new "},
    },
    "attendance-register": {
        "forbidden": {
            1: ["count ", "roll ", "absent "],
            2: ["roll ", "absent "],
            3: ["roll ", "absent "],
            4: ["roll ", "absent "],
            5: ["absent "],
            6: ["absent "],
        },
        "required": {3: "count ", 5: "roll ", 7: "absent "},
    },
    # Rippling, LeetCode format. Function levels are kept apart by input
    # shape, design levels by which methods the operations line calls.
    # Level 2 is the only one whose input is a list of lists.
    "rippling-median-salary": {
        "forbidden": {},
        "required": {},
        "input_forbidden": {1: ["[["]},
        "input_required": {2: "[["},
    },
    # Only level 2 answers a list, and only level 3 can answer UNKNOWN.
    "rippling-hand-ranking": {
        "forbidden": {1: ["["], 2: ["UNKNOWN"]},
        "required": {2: "[", 3: "UNKNOWN"},
    },
    # Assignees always start with @, and a task names a parent only when its
    # parent_id holds a number or a digit string.
    "rippling-task-list": {
        "forbidden": {},
        "required": {},
        "input_forbidden": {
            1: ['"assignee":"@']
            + ['"parent_id":%d' % d for d in range(10)]
            + ['"parent_id":"%d' % d for d in range(10)],
            2: ['"assignee":"@'],
        },
        "input_required": {2: '"parent_id":', 3: '"assignee":"@'},
    },
    "rippling-logger-handlers": {
        "forbidden": {},
        "required": {},
        "input_forbidden": {
            1: ['"search"', '"addChain"', '"PREFIX"', '"SUFFIX"'],
            2: ['"addChain"', '"PREFIX"', '"SUFFIX"'],
        },
        "input_required": {2: '"search"', 3: '"addChain"'},
    },
    "rippling-access-manager": {
        "forbidden": {},
        "required": {},
        "input_forbidden": {1: ['"revokeAccess"', "null"]},
        "input_required": {2: '"revokeAccess"'},
    },
    "microsoft-block-allocator": {
        "forbidden": {},
        "required": {},
        "input_forbidden": {1: ['"freeBlocks"', '"largestFreeRun"', '"allocateExtents"'], 2: ['"allocateExtents"']},
        "input_required": {2: '"freeBlocks"', 3: '"allocateExtents"'},
    },
    "microsoft-lru-ttl-cache": {
        "forbidden": {},
        "required": {},
        "input_forbidden": {1: ['"advance"', '"putWithTtl"', '"stats"', '"resize"'], 2: ['"stats"', '"resize"']},
        "input_required": {2: '"putWithTtl"', 3: '"stats"'},
    },
    "microsoft-top-k-frequent": {
        "forbidden": {},
        "required": {},
        "input_forbidden": {2: ['"topK"']},
        "input_required": {3: '"topK"'},
    },
    "rippling-snapshot-map": {
        "forbidden": {},
        "required": {},
        "input_forbidden": {1: ['"remove"']},
        "input_required": {2: '"remove"'},
    },
    "rippling-parentheses-depth": {
        "forbidden": {},
        "required": {},
        "input_forbidden": {1: ["[", "{"]},
        "input_required": {2: "["},
    },
    "rippling-expense-rules": {
        "forbidden": {},
        "required": {},
        "input_forbidden": {1: ["max_trip"]},
        "input_required": {2: "max_trip"},
    },
    "rippling-kv-transactions": {
        "forbidden": {},
        "required": {},
        "input_forbidden": {1: ['"begin"', '"commit"', '"rollback"']},
        "input_required": {2: '"begin"'},
    },
    "rippling-delivery-cost": {
        "forbidden": {},
        "required": {},
        "input_forbidden": {
            1: ['"payUpTo"', '"getTotalCostUnpaid"', '"maxActiveDrivers"', '"updateDriverRate"'],
            2: ['"maxActiveDrivers"', '"updateDriverRate"'],
            3: ['"updateDriverRate"'],
        },
        "input_required": {2: '"payUpTo"', 3: '"maxActiveDrivers"', 4: '"updateDriverRate"'},
    },
    "rippling-music-analytics": {
        "forbidden": {},
        "required": {},
        "input_forbidden": {
            1: ['"recentSongs"', '"starSong"', '"unstarSong"', '"lastStarred"'],
            2: ['"starSong"', '"unstarSong"', '"lastStarred"'],
        },
        "input_required": {2: '"recentSongs"', 3: '"starSong"'},
    },
    # A cycle is the only way setCell answers false.
    "rippling-spreadsheet": {
        "forbidden": {2: ["false"]},
        "required": {3: "false"},
    },
    "rippling-article-votes": {
        "forbidden": {},
        "required": {},
        "input_forbidden": {
            1: ['"getLastFlips"', '"getArticlesByScore"', '"getUserLastVote"'],
            2: ['"getArticlesByScore"', '"getUserLastVote"'],
        },
        "input_required": {2: '"getLastFlips"', 3: '"getUserLastVote"'},
    },
}

MIN_CASES_PER_LEVEL = 5


# `# ---- level 2 ----` in Python, `// ---- level 2 ----` in JavaScript.
BAND = re.compile(
    r"^[ \t]*(?:#|//)[ \t]*-*[ \t]*level[ \t]+(\d+)[ \t]*-*[ \t]*$", re.IGNORECASE
)

# What a starter line declares, mirroring declaredName in src/problems/starter.ts.
PY_DEF = re.compile(r"\s*def\s+([A-Za-z_]\w*)")
JS_FUNCTION = re.compile(r"\s*(?:export\s+)?(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(")
JS_METHOD = re.compile(r"\s+(?:static\s+)?(?:async\s+)?([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*\{")
JS_KEYWORDS = {"if", "for", "while", "switch", "catch", "function", "return", "constructor"}
# LeetCode's JavaScript function stub, `var name = function(`. Its design stub's
# `Name.prototype.method = function(` lines are left out on purpose: prototype
# methods elsewhere are named log or warn, words any statement uses, and a
# design level's methods are already held to this through the Python starter.
JS_ASSIGNED = re.compile(r"\s*(?:var|let|const)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s+)?function\b")


def declared_name(line):
    for pattern in (PY_DEF, JS_FUNCTION, JS_ASSIGNED):
        found = pattern.match(line)
        if found:
            return found.group(1)
    found = JS_METHOD.match(line)
    if found and found.group(1) not in JS_KEYWORDS:
        return found.group(1)
    return None


def band_levels(source):
    """Method name to the level whose `# ---- level N ----` band introduces it.

    A starter with no bands puts everything at level 1, which is the right
    answer for a single stage problem and for a tiered one whose later levels
    change the tick rather than add methods.
    """
    level = 1
    found = {}
    for line in source.splitlines():
        band = BAND.match(line)
        if band:
            level = int(band.group(1))
            continue
        name = declared_name(line)
        if name and not name.startswith("__"):
            # The first band to declare a name introduces it. A later band can
            # declare it again on a new class that implements an earlier
            # interface (a TokenBucket's `allow`), and that is not a new method.
            found.setdefault(name, level)
    return found


def without_previews(meta):
    """Drop the two fields that are allowed to describe every level.

    `summary` is what the problem list shows, and a `LevelSpec.description` is
    the roadmap line, documented as safe to display before its level unlocks.
    Both exist to say what the whole problem is about, so neither counts as
    having introduced a method. Everything else does.
    """
    kept = []
    skipping = False
    for line in meta.splitlines():
        if skipping:
            # A field body runs until the next key at the same indent.
            if re.match(r"^  \w+[,:]", line):
                skipping = False
            else:
                continue
        if re.match(r"^  summary:", line):
            skipping = True
            continue
        if re.match(r"^      description: ", line):
            continue
        kept.append(line)
    return "\n".join(kept)


def source_text(meta):
    """The problem's `source`, wherever the file defines it.

    It is shown folded under the statement before any level is cleared, so a
    method it names counts as introduced at level 1, even when the field sits
    after the levels in the file.
    """
    found = re.search(r"(?:^const source = |^  source:\s*)`(.*?)`", meta, re.S | re.M)
    return found.group(1) if found else ""


def visible_through(meta, level):
    """The metadata a solver working on `level` has been shown."""
    marker = "      level: {},".format(level + 1)
    shown = meta.split(marker)[0] if marker in meta else meta
    return without_previews(shown) + "\n" + source_text(meta)


def names(text, method):
    """Find an explicit API mention, rather than an ordinary prose word.

    Overviews can preview features such as undo or search before those
    methods unlock. Public signatures, calls, and API names are marked as
    code in the authored HTML. Word boundaries still distinguish find from
    findKey and scan from scan_by_prefix.
    """
    pattern = r"\b{}\b".format(re.escape(method))
    return any(
        re.search(pattern, code) is not None
        for code in re.findall(r"<code\b[^>]*>(.*?)</code>", text, re.S)
    )


def check_starter(folder, slug):
    """A starter band may only name methods its own level has explained.

    Two failures live here. A method the solver can see before the statement
    introduces it leaks a later level, which is what the bands exist to stop.
    A method banded at level 3 that level 3 never mentions is the mirror image:
    a stub with no requirements attached to it.

    Every starter the problem ships is held to this, Python and JavaScript
    alike, so a statement that shows both signatures has to introduce both
    names at the level that bands them.
    """
    meta_path = os.path.join(folder, slug + ".ts")
    if not os.path.exists(meta_path):
        return []
    meta = open(meta_path, encoding="utf-8").read()

    problems = []
    for ext, label in ((".py", ""), (".js", " (JavaScript)")):
        starter_path = os.path.join(folder, slug + ".starter" + ext)
        if not os.path.exists(starter_path):
            continue
        source = open(starter_path, encoding="utf-8").read()
        # Parsed as well as scanned, so a starter that does not compile fails
        # here rather than in the browser. scripts/verify.ts runs the
        # JavaScript one, which is its compile check.
        if ext == ".py":
            ast.parse(source)
        bands = band_levels(source)

        for name, level in sorted(bands.items()):
            if not names(visible_through(meta, level), name):
                problems.append(
                    "{}: starter{} exposes {} at level {} but level {} never mentions it".format(
                        slug, label, name, level, level
                    )
                )
            elif level > 1 and names(visible_through(meta, level - 1), name):
                problems.append(
                    "{}: {} is banded at level {}{} but level {} already names it".format(
                        slug, name, level, label, level - 1
                    )
                )
    return problems


def main():
    # Keep the distinction between feature previews and actual API leaks.
    assert not names("Find a key, then add search and undo later.", "search")
    assert not names("<code>findKey(document, key)</code>", "find")
    assert names("<code>find(documents, query)</code>", "find")
    assert names("Call <code>undo</code> to reverse the change.", "undo")
    failures = []
    for folder, slug in discover(ROOT):
        rules = RULES.get(slug)
        tests = read_tests(slug)
        levels = sorted({test["level"] for test in tests})
        if len(levels) < 2:
            continue

        for level in levels:
            at_level = [t for t in tests if t["level"] == level]
            if len(at_level) < MIN_CASES_PER_LEVEL:
                failures.append(
                    "{}: level {} has only {} cases".format(
                        slug, level, len(at_level)
                    )
                )
            if not any(t["sample"] for t in at_level):
                failures.append(
                    "{}: level {} has no sample case".format(slug, level)
                )

        starter_leaks = check_starter(folder, slug)
        failures.extend(starter_leaks)

        if not rules:
            continue

        for level, phrases in rules["forbidden"].items():
            earlier = [t for t in tests if t["level"] <= level]
            for test in earlier:
                for phrase in phrases:
                    if phrase in test.get("expected", ""):
                        failures.append(
                            "{}: {} is at level {} but its output contains '{}'".format(
                                slug, test["id"], test["level"], phrase
                            )
                        )

        for level, phrase in rules["required"].items():
            at_level = [t for t in tests if t["level"] == level]
            if not any(phrase in t.get("expected", "") for t in at_level):
                failures.append(
                    "{}: no level {} case ever produces '{}'".format(
                        slug, level, phrase
                    )
                )

        # The same two rules on the input, for a level that changes what
        # a line may say rather than what comes back.
        for level, phrases in rules.get("input_forbidden", {}).items():
            for test in [t for t in tests if t["level"] <= level]:
                for phrase in phrases:
                    if phrase in test["input"]:
                        failures.append(
                            "{}: {} is at level {} but its input contains '{}'".format(
                                slug, test["id"], test["level"], phrase
                            )
                        )

        for level, phrase in rules.get("input_required", {}).items():
            at_level = [t for t in tests if t["level"] == level]
            if not any(phrase in t["input"] for t in at_level):
                failures.append(
                    "{}: no level {} case ever sends '{}'".format(slug, level, phrase)
                )

        print("{:<34} levels {} checked".format(slug, levels))

    if failures:
        print("\n{} problems:\n".format(len(failures)))
        for failure in failures:
            print(" -", failure)
        sys.exit(1)

    print("\nEvery tiered problem keeps later behaviour out of earlier levels.")


main()
