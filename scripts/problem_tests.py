"""Where the test cases live, and how to move them.

The suites are 38 MB of generated JSON, so they are not in git. Each one is a
file in the public `problem-tests` bucket on Supabase, named after its own
content (`lru-cache.<hash>.json`), and src/problems/tests.manifest.json says
which version each problem uses. Git therefore still records exactly which
cases a commit was written against, an old deploy keeps reading the version it
shipped with, and a published file never changes.

On this machine the suites sit in .problem-tests/, which git ignores. Edit
them there, then publish:

    py scripts/problem_tests.py pull           fetch whatever is missing or out of date
    py scripts/problem_tests.py push [name]    upload an edited suite, update the manifest
    py scripts/problem_tests.py check          fail if an edit here is not published yet

`pull` never overwrites an edit. The scripts here call it themselves, so a
fresh clone works without a setup step. Publishing needs `npx supabase login`
and `npx supabase link` once.
"""

import contextlib
import hashlib
import json
import os
import shutil
import subprocess
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
MANIFEST = os.path.join(REPO, "src", "problems", "tests.manifest.json")
CACHE = os.path.join(REPO, ".problem-tests")
# The version each local file had when it was last pulled or pushed, which is
# how an edit is told apart from a file that is merely old.
STATE = os.path.join(CACHE, "state.json")
SUFFIX = ".tests.json"
BUCKET = "problem-tests"
# The CLI uploads a folder under its own name, so this is also the path inside
# the bucket, and it has to be relative: C:/... reads as a URL to it.
STAGING = os.path.join(CACHE, "suites")


def tests_path(name):
    return os.path.join(CACHE, name + SUFFIX)


def read_tests(name):
    """A problem's cases. Call `names` or `discover` first, which fetch them."""
    with open(tests_path(name), encoding="utf-8") as handle:
        return json.load(handle)


def _load(path, fallback):
    if not os.path.exists(path):
        return fallback
    with open(path, encoding="utf-8") as handle:
        return json.load(handle)


def _save(path, value):
    text = json.dumps(value, indent=2, sort_keys=True) + "\n"
    _write(path, text.encode("utf-8"))


def _write(path, data):
    # Swapped in whole, so checks running side by side never read half a file.
    part = "%s.%d.part" % (path, os.getpid())
    with open(part, "wb") as handle:
        handle.write(data)
    os.replace(part, path)


def _bytes(path):
    # Python writes \r\n on Windows. JSON never holds a raw \r, so dropping it
    # is safe and keeps one suite one version on every machine.
    with open(path, "rb") as handle:
        return handle.read().replace(b"\r\n", b"\n")


@contextlib.contextmanager
def _lock():
    """One process at a time, so checks started side by side do not collide.

    The system drops the lock when its holder dies, so none is ever left over.
    """
    with open(os.path.join(CACHE, "lock"), "a+b") as handle:
        if os.name == "nt":
            import msvcrt

            handle.seek(0)
            while True:
                try:
                    msvcrt.locking(handle.fileno(), msvcrt.LK_NBLCK, 1)
                    break
                except OSError:
                    time.sleep(0.2)
            try:
                yield
            finally:
                handle.seek(0)
                msvcrt.locking(handle.fileno(), msvcrt.LK_UNLCK, 1)
        else:
            import fcntl

            fcntl.flock(handle, fcntl.LOCK_EX)
            yield


def version(data):
    return hashlib.sha256(data).hexdigest()[:16]


def _local():
    if not os.path.isdir(CACHE):
        return {}
    return {
        entry[: -len(SUFFIX)]: version(_bytes(os.path.join(CACHE, entry)))
        for entry in os.listdir(CACHE)
        if entry.endswith(SUFFIX)
    }


def _download(base, name, wanted):
    request = urllib.request.Request(
        "%s/%s.%s.json" % (base, name, wanted), headers={"User-Agent": "problem-tests"}
    )
    for attempt in range(3):
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                data = response.read()
            break
        except OSError:
            if attempt == 2:
                raise
            time.sleep(1 + attempt)
    if version(data) != wanted:
        raise SystemExit("%s: the download does not match its version" % name)
    _write(tests_path(name), data)


def _compare(manifest):
    """What to fetch, what is edited here, and the state once that is done."""
    state, local = _load(STATE, {}), _local()
    wanted, edited = [], []
    for name, published in manifest["files"].items():
        if local.get(name) == published:
            state[name] = published
        elif name not in local or local[name] == state.get(name):
            wanted.append((name, published))
        else:
            edited.append(name)
    # New here, unless it is the leftover of a problem that was since removed.
    edited += [n for n in local if n not in manifest["files"] and local[n] != state.get(n)]
    return wanted, sorted(edited), state


def pull():
    """Fetch what is missing or out of date. Returns the names edited here."""
    manifest = _load(MANIFEST, None)
    os.makedirs(CACHE, exist_ok=True)
    wanted, edited, state = _compare(manifest)
    if not wanted and state == _load(STATE, {}):
        return edited
    with _lock():
        # Another process may have fetched it all while this one waited.
        wanted, edited, state = _compare(manifest)
        if wanted:
            with ThreadPoolExecutor(12) as pool:
                list(pool.map(lambda item: _download(manifest["base"], *item), wanted))
            state.update(wanted)
            print("Fetched %d test suites." % len(wanted), file=sys.stderr)
        if state != _load(STATE, {}):
            _save(STATE, state)
    return edited


_pulled = False


def names():
    """Every problem file name that has a suite, with the suites on disk."""
    global _pulled
    if not _pulled:
        pull()
        _pulled = True
    return {entry[: -len(SUFFIX)] for entry in os.listdir(CACHE) if entry.endswith(SUFFIX)}


def discover(root):
    """[(folder, name)] for every problem under root that has a suite."""
    have = names()
    return sorted(
        (
            (folder, entry[: -len(".ts")])
            for folder, _dirs, files in os.walk(root)
            for entry in files
            if entry.endswith(".ts") and entry[: -len(".ts")] in have
        ),
        key=lambda item: item[1],
    )


def push(only):
    edited = pull()
    unknown = sorted(set(only) - set(edited) - {"--all"})
    if unknown:
        raise SystemExit("Not edited here: " + ", ".join(unknown))
    if not edited:
        print("Nothing to publish.")
        return
    if len(edited) > 1 and not only:
        raise SystemExit(
            "%d suites are edited here: %s.\nName the ones to publish, or pass --all:\n"
            "    npm run tests:push -- %s" % (len(edited), ", ".join(edited), edited[0])
        )
    if only and "--all" not in only:
        edited = sorted(set(only))
    manifest, state = _load(MANIFEST, None), _load(STATE, {})
    fresh = {}
    shutil.rmtree(STAGING, ignore_errors=True)
    os.makedirs(STAGING)
    try:
        for name in edited:
            data = _bytes(tests_path(name))
            missing = [case["id"] for case in json.loads(data) if not case.get("expected")]
            if missing:
                raise SystemExit("%s: no expected output for %s. Run npm run gen." % (name, missing[0]))
            fresh[name] = version(data)
            _write(os.path.join(STAGING, "%s.%s.json" % (name, fresh[name])), data)
        # The Supabase CLI brings its own login, so no key is handled here.
        subprocess.run(
            [shutil.which("npx") or "npx", "--no-install", "supabase", "storage", "cp",
             "--experimental", "--linked", "--recursive", "--jobs", "8",
             "--content-type", "application/json", "--cache-control", "max-age=31536000",
             os.path.relpath(STAGING, REPO).replace(os.sep, "/"), "ss:///" + BUCKET],
            cwd=REPO, check=True, stdout=subprocess.DEVNULL,
        )
        # Read each one back before the manifest points anyone at it.
        for name, published in fresh.items():
            _download(manifest["base"], name, published)
    finally:
        shutil.rmtree(STAGING)
    manifest["files"].update(fresh)
    state.update(fresh)
    _save(MANIFEST, manifest)
    _save(STATE, state)
    print("Published %d: %s" % (len(fresh), ", ".join(sorted(fresh))))
    print("Commit src/problems/tests.manifest.json with your change.")


def check():
    edited = pull()
    for name in edited:
        print("- %s is edited here but not published" % name)
    if edited:
        raise SystemExit("Publish it with npm run tests:push -- <name>, or the site keeps the old cases.")
    print("Every test suite is published.")


if __name__ == "__main__":
    command = sys.argv[1] if len(sys.argv) > 1 else ""
    if command == "pull":
        for name in pull():
            print("%s is edited here, left alone" % name)
        print("%d test suites in .problem-tests/" % len(names()))
    elif command == "push":
        push(sys.argv[2:])
    elif command == "check":
        check()
    else:
        raise SystemExit(__doc__)
