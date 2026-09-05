"""Sandbox driver that executes a submission and its problem runner."""

import io
import json
import sys
import traceback

SOLUTION_FILE = "<solution>"
RUNNER_FILE = "<runner>"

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


def oop_arena_run(user_code, runner_code, test_input):
    namespace = {"__name__": "solution", "__builtins__": __builtins__}
    buffer = io.StringIO()
    saved_out, saved_err = sys.stdout, sys.stderr
    sys.stdout = buffer
    sys.stderr = buffer
    ok = True
    error = ""
    try:
        exec(compile(user_code, SOLUTION_FILE, "exec"), namespace)
        namespace["TEST_INPUT"] = test_input
        exec(compile(runner_code, RUNNER_FILE, "exec"), namespace)
    except BaseException as exc:  # noqa: BLE001 - report everything to the user
        ok = False
        error = _format_error(exc)
    finally:
        sys.stdout = saved_out
        sys.stderr = saved_err
    return json.dumps({"ok": ok, "stdout": buffer.getvalue(), "stderr": error})
