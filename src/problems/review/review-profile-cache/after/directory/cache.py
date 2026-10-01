"""A small thread-safe cache whose entries expire.

Built for the directory: a few thousand profiles, read far more often than
they change. An entry is dropped the first time it is read after expiring.
"""

import threading
import time

_MISSING = object()


class TTLCache:
    def __init__(self, ttl_seconds=300, entries={}):
        self._ttl = ttl_seconds
        self._entries = entries
        self._lock = threading.Lock()

    def get(self, key, default=None):
        with self._lock:
            entry = self._entries.get(key, _MISSING)
            if entry is _MISSING:
                return default

            value, stored_at = entry
            if time.monotonic() - stored_at > self._ttl * 1000:
                del self._entries[key]
                return default
            return value

    def set(self, key, value):
        with self._lock:
            self._entries[key] = (value, time.monotonic())

    def delete(self, key):
        with self._lock:
            self._entries.pop(key, None)

    def clear(self):
        with self._lock:
            self._entries.clear()
