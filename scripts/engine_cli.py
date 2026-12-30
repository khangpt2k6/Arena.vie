"""Lets the TypeScript checks use the Python half of the review engine.

One JSON request per line on stdin, one JSON answer per line on stdout:

  {"call": "grade",   "payload": {...}}   the review engine, see engine.py
  {"call": "explain", "payload": {...}}
  {"call": "command", "payload": {"files": {...}, "command": "pytest"}}
"""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src" / "lib" / "runtime" / "py"))
sys.dont_write_bytecode = True

import engine  # noqa: E402
import workspace  # noqa: E402


def answer(request):
    payload = request["payload"]
    if request["call"] == "command":
        return json.loads(workspace.run_command(json.dumps(payload["files"]), payload["command"]))
    if request["call"] == "suite":
        return engine.run_graded_suite(payload["files"], payload["tests"])
    return json.loads(getattr(engine, request["call"] + "_json")(json.dumps(payload)))


for line in sys.stdin:
    if line.strip():
        sys.stdout.write(json.dumps(answer(json.loads(line))) + "\n")
        sys.stdout.flush()
