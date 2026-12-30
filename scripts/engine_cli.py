"""Lets the TypeScript checks use the Python half of the review engine.

One JSON request per line on stdin, one JSON answer per line on stdout:

  {"call": "grade",   "payload": {...}}   the review engine, see engine.py
  {"call": "explain", "payload": {...}}
  {"call": "command", "payload": {"files": {...}, "command": "pytest"}}
  {"call": "one_by_one", ...}   every test the way the judge falls back to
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
    if request["call"] == "one_by_one":
        return {node: workspace.run_graded_test(payload["files"], payload["tests"], node) for node in payload["nodes"]}
    return json.loads(getattr(engine, request["call"] + "_json")(json.dumps(payload)))


for line in sys.stdin:
    if line.strip():
        sys.stdout.write(json.dumps(answer(json.loads(line))) + "\n")
        sys.stdout.flush()
