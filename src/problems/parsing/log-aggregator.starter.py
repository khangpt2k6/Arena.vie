class LogAggregator:
    """Reads access log lines one at a time and answers questions about them.

    A good line has service, path, status and latency_ms fields, in any order,
    among any number of other tokens. Blank lines are skipped. Every other line
    is rejected and counted.
    """

    def __init__(self) -> None:
        raise NotImplementedError

    def ingest(self, line: str) -> bool:
        """True if the line was accepted, False if it was blank or rejected."""
        raise NotImplementedError

    def error_rate(self, service: str) -> float | None:
        """Share of the service's accepted lines with status 500 or more, or None."""
        raise NotImplementedError

    def slowest_paths(self, k: int) -> list[str]:
        """Up to k paths, highest average latency first, ties by path name."""
        raise NotImplementedError

    def status_counts(self) -> dict[str, int]:
        """Accepted lines per status class, like {'2xx': 3, '5xx': 1}."""
        raise NotImplementedError

    def rejected(self) -> int:
        """How many non-blank lines were rejected so far."""
        raise NotImplementedError
