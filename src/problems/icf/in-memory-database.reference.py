class Field:
    """One value plus the moment it stops existing. None means it never does."""

    def __init__(self, value: str, expires_at):
        self.value = value
        self.expires_at = expires_at

    def alive(self, timestamp: int) -> bool:
        return self.expires_at is None or timestamp < self.expires_at

    def remaining(self, timestamp: int):
        return None if self.expires_at is None else self.expires_at - timestamp


class Database:
    """Every read filters on liveness. Nothing is ever swept in the background."""

    def __init__(self) -> None:
        self._records = {}
        self._backups = []

    def _fields(self, timestamp: int, key: str) -> dict:
        record = self._records.get(key, {})
        return {
            name: field
            for name, field in record.items()
            if field.alive(timestamp)
        }

    def _write(self, timestamp: int, key: str, field: str, value: str, ttl) -> None:
        record = self._records.setdefault(key, {})
        expires_at = None if ttl is None else timestamp + ttl
        record[field] = Field(value, expires_at)

    def set(self, timestamp: int, key: str, field: str, value: str) -> None:
        self._write(timestamp, key, field, value, None)

    def set_with_ttl(
        self, timestamp: int, key: str, field: str, value: str, ttl: int
    ) -> None:
        self._write(timestamp, key, field, value, ttl)

    def get(self, timestamp: int, key: str, field: str):
        found = self._fields(timestamp, key).get(field)
        return None if found is None else found.value

    def delete(self, timestamp: int, key: str, field: str) -> bool:
        record = self._records.get(key)
        if record is None:
            return False
        found = record.get(field)
        if found is None or not found.alive(timestamp):
            return False
        del record[field]
        return True

    def scan(self, timestamp: int, key: str) -> list:
        return self.scan_by_prefix(timestamp, key, '')

    def scan_by_prefix(self, timestamp: int, key: str, prefix: str) -> list:
        alive = self._fields(timestamp, key)
        return [
            '%s(%s)' % (name, alive[name].value)
            for name in sorted(alive)
            if name.startswith(prefix)
        ]

    def backup(self, timestamp: int) -> int:
        snapshot = {}
        for key in self._records:
            alive = self._fields(timestamp, key)
            if not alive:
                continue
            snapshot[key] = {
                name: (field.value, field.remaining(timestamp))
                for name, field in alive.items()
            }
        self._backups.append((timestamp, snapshot))
        return len(snapshot)

    def restore(self, timestamp: int, time_to_restore: int) -> int:
        chosen = None
        for moment, snapshot in self._backups:
            if moment <= time_to_restore:
                chosen = snapshot
        if chosen is None:
            return 0
        self._records = {}
        for key, fields in chosen.items():
            record = {}
            for name, (value, remaining) in fields.items():
                expires_at = None if remaining is None else timestamp + remaining
                record[name] = Field(value, expires_at)
            self._records[key] = record
        return len(self._records)
