class Database:
    def __init__(self) -> None:
        raise NotImplementedError

    # ---- level 1 ----------------------------------------------------------
    def set(self, timestamp: int, key: str, field: str, value: str) -> None:
        raise NotImplementedError

    def get(self, timestamp: int, key: str, field: str) -> str | None:
        raise NotImplementedError

    def delete(self, timestamp: int, key: str, field: str) -> bool:
        raise NotImplementedError

    # ---- level 2 ----------------------------------------------------------
    def scan(self, timestamp: int, key: str) -> list[str]:
        raise NotImplementedError

    def scan_by_prefix(self, timestamp: int, key: str, prefix: str) -> list[str]:
        raise NotImplementedError

    # ---- level 3 ----------------------------------------------------------
    def set_with_ttl(
        self, timestamp: int, key: str, field: str, value: str, ttl: int
    ) -> None:
        raise NotImplementedError

    # ---- level 4 ----------------------------------------------------------
    def backup(self, timestamp: int) -> int:
        raise NotImplementedError

    def restore(self, timestamp: int, time_to_restore: int) -> int:
        raise NotImplementedError
