from datetime import datetime, timezone


def iso(seconds: int) -> str:
    """A clock second as UTC text, like 2026-09-21T14:13:20Z. Never the server's local time."""
    return datetime.fromtimestamp(seconds, tz=timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
