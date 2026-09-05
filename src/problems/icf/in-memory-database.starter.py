class Database:
    def __init__(self) -> None:
        raise NotImplementedError

    def set(self, timestamp: int, key: str, field: str, value: str) -> None:
        raise NotImplementedError

    def get(self, timestamp: int, key: str, field: str) -> str | None:
        raise NotImplementedError

    def delete(self, timestamp: int, key: str, field: str) -> bool:
        raise NotImplementedError
