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


RUNNER_ONLY_NOTE = (
    "The judge itself crashed while handling a value your code returned, so the "
    "traceback below points at the judge rather than at your code. Check the "
    "return type of the method this command calls. The table underneath shows "
    "what it was supposed to return." + chr(10) * 2
)


def _format_error(exc):
    parts = traceback.format_exception(type(exc), exc, exc.__traceback__)
    kept = []
    in_solution = False
    in_runner = False
    for part in parts:
        if part.startswith("Traceback"):
            kept.append(part)
        elif _is_frame_line(part):
            if SOLUTION_FILE in part:
                in_solution = True
                kept.append(part)
            elif RUNNER_FILE in part:
                in_runner = True
                kept.append(part)
        else:
            kept.append(part)
    text = "".join(kept)
    if not text.strip():
        return "".join(parts)
    # No frame in the submission means the value handed back was the problem.
    if in_runner and not in_solution:
        return RUNNER_ONLY_NOTE + text
    return text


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


def oop_arena_run_io(user_code, stdin_text):
    """Run a file the way an online judge does: stdin in, stdout compared.

    The built in problems drive the solver's classes from a runner and judge
    only what that runner passes to emit. A problem written inside a room has
    no runner: the candidate reads input() and prints an answer. So here
    stdout is the judged channel, and stderr is kept apart so a traceback
    never gets compared against the expected output.

    __name__ is "__main__" on purpose, because the shape everybody writes is

        if __name__ == '__main__':
            n = int(input())
    """
    judged = io.StringIO()
    debug = io.StringIO()

    saved_in, saved_out, saved_err = sys.stdin, sys.stdout, sys.stderr
    sys.stdin = io.StringIO(stdin_text)
    sys.stdout = judged
    sys.stderr = debug

    ok = True
    error = ""
    try:
        exec(
            compile(user_code, SOLUTION_FILE, "exec"),
            {"__name__": "__main__", "__builtins__": __builtins__},
        )
    except BaseException as exc:  # noqa: BLE001 - report everything to the user
        ok = False
        error = _format_error(exc)
    finally:
        sys.stdin, sys.stdout, sys.stderr = saved_in, saved_out, saved_err

    return json.dumps(
        {
            "ok": ok,
            "stdout": judged.getvalue(),
            "debug": _clip(debug.getvalue()),
            "stderr": error,
        }
    )
