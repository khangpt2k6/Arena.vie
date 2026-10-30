from collections import OrderedDict
from dataclasses import dataclass

from blobs.models import BlobProperties
from blobs.names import split_path


@dataclass
class _Entry:
    props: BlobProperties
    expires_at: int     # the first clock second this entry is no longer served


@dataclass(frozen=True)
class CacheStats:
    hits: int
    misses: int
    evictions: int      # entries dropped to make room, never entries that expired


class MetadataCache:
    """Recently read blob properties, keyed by blob path, so a HEAD skips the store.

    Least recently used eviction with a time to live. "Stage 2" in README.md
    is the spec, boundaries included.
    """

    def __init__(self, capacity: int, ttl: int, clock):
        if capacity < 0 or ttl <= 0:
            raise ValueError("capacity must be >= 0 and ttl > 0")
        self.capacity = capacity
        self.ttl = ttl
        self.clock = clock
        # Least recently used first. move_to_end(key) marks an entry as just used.
        self._entries: OrderedDict[str, _Entry] = OrderedDict()
        self._hits = 0
        self._misses = 0
        self._evictions = 0

    def get(self, path: str) -> BlobProperties | None:
        """The cached properties for `path`, or None on a miss."""
        entry = self._entries.get(path)
        if entry is not None and self._expired(entry, self.clock.now()):
            del self._entries[path]
            entry = None
        if entry is None:
            self._misses += 1
            return None
        # A read makes the entry recent. It does not make it live longer.
        self._entries.move_to_end(path)
        self._hits += 1
        return entry.props

    def put(self, path: str, props: BlobProperties) -> None:
        """Remember `props` for `path`, evicting if the cache is full."""
        if self.capacity == 0:
            return
        now = self.clock.now()
        if path not in self._entries and len(self._entries) >= self.capacity:
            self._drop_expired(now)
            if len(self._entries) >= self.capacity:
                self._evict_lru()
        # Assigning to a key already present keeps its place, so move it too.
        self._entries[path] = _Entry(props, now + self.ttl)
        self._entries.move_to_end(path)

    def invalidate(self, path: str) -> None:
        """Forget `path`, if it is cached."""
        self._entries.pop(path, None)

    def invalidate_container(self, container: str) -> None:
        """Forget every blob in `container`, and nothing in any other container."""
        for path in [path for path in self._entries if split_path(path)[0] == container]:
            del self._entries[path]

    def stats(self) -> CacheStats:
        return CacheStats(self._hits, self._misses, self._evictions)

    def keys(self) -> list[str]:
        """Live paths, least recently used first. Reading them is not a use."""
        self._drop_expired(self.clock.now())
        return list(self._entries)

    def __len__(self) -> int:
        """Live entries only. As far as a caller can tell, an expired entry is gone."""
        self._drop_expired(self.clock.now())
        return len(self._entries)

    # ---------------------------------------------------------- helpers

    def _expired(self, entry: _Entry, now: int) -> bool:
        """Put at second t, an entry is served through t + ttl - 1 and expired from t + ttl."""
        return now >= entry.expires_at

    def _drop_expired(self, now: int) -> None:
        """Remove every expired entry. Expiring is not an eviction."""
        for path in [path for path, entry in self._entries.items() if self._expired(entry, now)]:
            del self._entries[path]

    def _evict_lru(self) -> None:
        """Make room by dropping the least recently used entry."""
        self._entries.popitem(last=False)
        self._evictions += 1
