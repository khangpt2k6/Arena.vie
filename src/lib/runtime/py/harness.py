"""Sandbox driver that executes a submission and its problem runner.

Two output channels are kept apart on purpose. Only what the problem runner
passes to `emit` is judged. Anything the submission prints goes to a separate
debug buffer, so `print` is a real debugging tool here rather than a way to
corrupt your own answer.
"""

import io
import json
import sys
import traceback

SOLUTION_FILE = "<solution>"
RUNNER_FILE = "<runner>"
DEBUG_LIMIT = 20000

sys.setrecursionlimit(3000)


def _is_frame_line(part):
    return part.lstrip().startswith("File \"")


def _format_error(exc):
    parts = traceback.format_exception(type(exc), exc, exc.__traceback__)
    kept = []
    for part in parts:
        if part.startswith("Traceback"):
            kept.append(part)
        elif _is_frame_line(part):
            if SOLUTION_FILE in part or RUNNER_FILE in part:
                kept.append(part)
        else:
            kept.append(part)
    text = "".join(kept)
    return text if text.strip() else "".join(parts)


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
    try:
        exec(compile(user_code, SOLUTION_FILE, "exec"), namespace)
        namespace["TEST_INPUT"] = test_input
        namespace["emit"] = emit
        exec(compile(runner_code, RUNNER_FILE, "exec"), namespace)
    except BaseException as exc:  # noqa: BLE001 - report everything to the user
        ok = False
        error = _format_error(exc)
    finally:
        sys.stdout = saved_out
        sys.stderr = saved_err

    return json.dumps(
        {
            "ok": ok,
            "stdout": judged.getvalue(),
            "debug": _clip(debug.getvalue()),
            "stderr": error,
        }
    )
