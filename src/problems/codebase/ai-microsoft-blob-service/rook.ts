import type { RookEdit, RookScript } from '../../../lib/rook/types'

const COUNTED: RookEdit[] = [
  {
    kind: 'define',
    name: 'EtagSource',
    code: `
class EtagSource:
    """Issues the ETag for every new version of a blob in one store.

    Every call returns a value this source has never returned before. Two
    versions of a blob never share an ETag, and neither do a blob and the one
    created again under its name after a delete, even when they are written in
    the same second with the same bytes.
    """

    def __init__(self):
        self._issued = 0

    def issue(self, modified: int, size: int) -> str:
        """The ETag for a version written at clock second \`modified\`, \`size\` bytes long."""
        # Two writes can share a second and a length, so the count of ETags issued
        # tells them apart. The time stays in front for anyone reading logs.
        self._issued += 1
        return f'"0x{modified:X}{self._issued:08X}"'
`,
  },
]

/** `get` and the two invalidations. `put` has more rules, so it is a step of its own. */
const GET_AND_FORGET: RookEdit[] = [
  {
    kind: 'define',
    name: 'MetadataCache.get',
    code: `
def get(self, path: str) -> BlobProperties | None:
    """The cached properties for \`path\`, or None on a miss."""
    entry = self._entries.get(path)
    if entry is None or self._expired(entry, self.clock.now()):
        self._entries.pop(path, None)
        self._misses += 1
        return None
    self._entries.move_to_end(path)
    self._hits += 1
    return entry.props
`,
  },
  {
    kind: 'define',
    name: 'MetadataCache.invalidate',
    code: `
def invalidate(self, path: str) -> None:
    """Forget \`path\`, if it is cached."""
    self._entries.pop(path, None)
`,
  },
  {
    kind: 'define',
    name: 'MetadataCache.invalidate_container',
    code: `
def invalidate_container(self, container: str) -> None:
    """Forget every blob in \`container\`, and nothing in any other container."""
    for path in [path for path in self._entries if split_path(path)[0] == container]:
        del self._entries[path]
`,
  },
]

const DROPS: RookEdit[] = [
  {
    kind: 'define',
    name: 'BlobService.delete_container',
    code: `
def delete_container(self, name: str) -> None:
    self.store.delete_container(name)
    self.cache.invalidate_container(name)
`,
  },
  {
    kind: 'define',
    name: 'BlobService.put_blob',
    code: `
def put_blob(
    self,
    container: str,
    name: str,
    content: bytes,
    *,
    content_type: str = DEFAULT_TYPE,
    metadata: dict[str, str] | None = None,
    if_match: str | None = None,
    if_none_match: str | None = None,
) -> BlobProperties:
    check_blob_name(name)
    props = self.store.put_blob(
        container,
        name,
        content,
        content_type=content_type,
        metadata=metadata,
        if_match=if_match,
        if_none_match=if_none_match,
    )
    self.cache.invalidate(props.path)
    return props
`,
  },
  {
    kind: 'define',
    name: 'BlobService.set_metadata',
    code: `
def set_metadata(
    self,
    container: str,
    name: str,
    metadata: dict[str, str],
    *,
    if_match: str | None = None,
) -> BlobProperties:
    props = self.store.set_metadata(container, name, metadata, if_match=if_match)
    self.cache.invalidate(props.path)
    return props
`,
  },
  {
    kind: 'define',
    name: 'BlobService.delete_blob',
    code: `
def delete_blob(self, container: str, name: str, *, if_match: str | None = None) -> None:
    self.store.delete_blob(container, name, if_match=if_match)
    self.cache.invalidate(blob_path(container, name))
`,
  },
]

const putEdits = (body: string): RookEdit[] => [
  {
    kind: 'define',
    name: 'MetadataCache.put',
    code: `
def put(self, path: str, props: BlobProperties) -> None:
    """Remember \`props\` for \`path\`, evicting if the cache is full."""
    if self.capacity == 0:
        return
${body}
`,
  },
]

/** The last takes of `put`. They differ only in when a full cache evicts. */
const popFirst = (evict: string) =>
  putEdits(`    now = self.clock.now()
    # Out first, so the new entry always goes in at the recent end.
    self._entries.pop(path, None)
    if len(self._entries) >= self.capacity:
        self._drop_expired(now)
${evict}
    self._entries[path] = _Entry(props, now + self.ttl)`)

const PUT = popFirst(`        if len(self._entries) >= self.capacity:
            self._evict_lru()`)

export const rook: RookScript = {
  slug: 'ai-microsoft-blob-service',
  stages: [
    {
      stage: 1,
      cues: [
        'test_stage1', 'stage1_', 'etag', 'if_match', 'if-match', 'if_none_match', '412', 'check_write', 'conditions.py',
        'store.py', 'issue()', 'docstring', 'lost update', ' race', ' racing', 'deploy', 'overwrote', 'stale write',
        'same second', 'twice in', 'the bytes', 'same bytes', 'same content', 'same file', 'change the content',
        'about set_metadata', 'checksum', 'crc', 'hash', 'a counter', 'uuid', 'unique', 'root cause',
      ],
      explain:
        "Stage 1 is the lost update. A write with `if_match` may go ahead only while the blob is still at that ETag. The slower deploy sent an old one and was let through. `check_write` compares it with the blob's current ETag and does that right, so the two values must have been equal. Every write gets its ETag from `EtagSource.issue` in `blobs/etag.py`. Take the writes in the racing test one by one and work out by hand what it gives each of them. The `EtagSource` docstring says what an ETag has to promise.",
      steps: [
        {
          id: 'etag',
          takes: [
            {
              id: 'etag-checksum',
              path: 'blobs/store.py',
              read: ['blobs/conditions.py', 'blobs/etag.py', 'blobs/store.py'],
              say: 'The comparison is right: the two ETags are equal. `issue` builds one from the clock second and the content length, and the faster deploy wrote 15 bytes over 15 bytes in the same second. `put_blob` and `set_metadata` now share a helper that passes a CRC32 of the content instead of its length. It fills the same eight hex digits, and any change to the content changes the ETag.',
              why: 'Stamp both writes with a checksum of the content, not its length.',
              edits: [
                {
                  kind: 'swap',
                  text: 'from dataclasses import replace\n',
                  with: 'from dataclasses import replace\nfrom zlib import crc32\n',
                  unless: 'from zlib import crc32',
                },
                { kind: 'swap', text: 'self.etags.issue(now, len(content))', with: 'self._stamp(now, content)' },
                { kind: 'swap', text: 'self.etags.issue(now, blob.properties.size)', with: 'self._stamp(now, blob.content)' },
                {
                  kind: 'define',
                  name: 'BlobStore._stamp',
                  code: `
def _stamp(self, now: int, content: bytes) -> str:
    """The ETag for \`content\` written at second \`now\`."""
    return self.etags.issue(now, crc32(content))
`,
                },
              ],
              flawed: true,
              theme: 'concurrency',
              culprit: 'return self.etags.issue(now, crc32(content))',
              note: 'The same bytes give the same checksum. Write a blob twice in one second, or tag it with `set_metadata`, and the ETag does not change, so a stale `if_match` still goes through. The `EtagSource` docstring rules that out: "the same second with the same bytes".',
            },
            {
              id: 'etag-count',
              path: 'blobs/etag.py',
              read: ['blobs/etag.py'],
              say: 'The checksum leaves a hole: within a second the same bytes give the same ETag, and `set_metadata` never changes the bytes. The cause is `issue` itself. `EtagSource` now counts every ETag it hands out and puts that count where the length was, so no two calls can match, whichever write makes them. `size` stays in the signature, but nothing reads it now, whatever the store passes.',
              why: 'Give every version an ETag of its own, at the source.',
              edits: COUNTED,
              flawed: false,
              note: 'One count behind every ETag covers both writes, and a blob created again after a delete. It is fixed in the function that makes the promise.',
            },
            {
              id: 'etag-count-again',
              path: 'blobs/etag.py',
              read: ['blobs/store.py'],
              say: 'I would keep this one. The docstring asks for a value no earlier call has returned, even in the same second with the same bytes. A count that only goes up gives that to a put, to `set_metadata` and to a blob created again after a delete. No signature changes, and neither does any caller. Same edit.',
              why: 'Give every version an ETag of its own, at the source.',
              edits: COUNTED,
              flawed: false,
              note: 'The same edit as before, and it was right the first time.',
            },
          ],
        },
      ],
      done: "The Stage 1 tests pass. The slower deploy gets a 412 now, and the faster one's change stays.",
    },
    {
      stage: 2,
      // "cach", "invalid" and "get_prop" make those words count twice, so "the cache returns
      // the wrong etag" lands here. "ttl" on its own is also in "a little".
      cues: [
        'test_stage2', 'stage2_', 'cache', 'cach', 'lru', ' ttl', 'ttl ', '_ttl', 'evict', 'expir', 'invalidat', 'invalid',
        'capacity', 'recently', 'most recent', 'to the end', 'move_to_end', 'ordereddict', 'entry', 'entries',
        'get and put', 'implement get', 'implement put', 'get method', 'put method', 'now put', 'now get', 'do put', 'do get', 'get_properties', 'get_prop', 'delete_container', 'logs-archive',
        'old etag', 'served_stale', 'stale read', 'stale propert', 'stats', 'todo', 'notimplemented', 'service.py',
        'wire', 'wiring',
      ],
      explain:
        'Stage 2 has two halves. `MetadataCache` in `blobs/cache.py` needs `get`, `put`, `invalidate` and `invalidate_container`. Its entries sit in an `OrderedDict`, least recently used first, and the helpers at the bottom of the class already hold the expiry boundary and the eviction count. The other half is `blobs/service.py`. `get_properties` reads through the cache, so `put_blob`, `set_metadata`, `delete_blob` and `delete_container` each have to drop what they make stale. The README spells out the rules, so check each method against its own.',
      steps: [
        {
          id: 'get-forget',
          takes: [
            {
              id: 'get-forget',
              path: 'blobs/cache.py',
              read: ['blobs/cache.py', 'blobs/names.py'],
              say: 'The short methods first. `get` counts a miss for a missing or expired path, and an expired entry is dropped on the way out. A hit moves to the recent end and keeps the expiry it was put with. `invalidate` pops the path if it is there, and `invalidate_container` compares the container part of every path. None of them counts an eviction.',
              why: 'Look up a path, forget a path, forget a container.',
              edits: GET_AND_FORGET,
              flawed: false,
              note: 'A read makes an entry recent and leaves its expiry alone. Only a missing or expired path counts as a miss, and `split_path` keeps `logs-archive` cached when `logs` is cleared.',
            },
            {
              id: 'get-forget-again',
              path: 'blobs/cache.py',
              read: ['README.md'],
              say: "I would merge this one. The README says a read does not extend an entry's life, so a hit leaves `expires_at` alone. It also says expiry and invalidation are not evictions, so `_evictions` does not move. `split_path` gives the exact container, so clearing `logs` leaves `logs-archive` in place. Same edit.",
              why: 'Look up a path, forget a path, forget a container.',
              edits: GET_AND_FORGET,
              flawed: false,
              note: 'The same edit as before, and it was right the first time.',
            },
          ],
        },
        {
          id: 'wire',
          takes: [
            {
              id: 'wire',
              path: 'blobs/service.py',
              read: ['blobs/service.py'],
              say: 'The service next, now that both invalidations exist. Each write goes to the store first and drops its entry after, so a refused write raises before the cache is touched. `set_metadata` is in there too, because it makes a new version. The entry is dropped, not replaced, so the next read goes back to the store.',
              why: 'Drop what each of the four writes makes stale.',
              edits: DROPS,
              flawed: false,
              note: 'All four writes from the README, each dropping its entry once the store has taken the change. After a refused write the entry is still good, so it stays.',
            },
            {
              id: 'wire-again',
              path: 'blobs/service.py',
              read: [],
              say: 'The README names these four writes, asks each to drop what it made stale, and wants it done in the service. That is the whole diff. Storing the new properties instead would cache blobs nobody has read. A write the store refuses changed nothing, so its entry is still good. Same edit.',
              why: 'Drop what each of the four writes makes stale.',
              edits: DROPS,
              flawed: false,
              note: 'The same edit as before, and it was right the first time.',
            },
          ],
        },
        {
          // After the service, not before it. Until the writes are wired, a visible test
          // fails through `put`, and a mistake in it would be in plain sight.
          id: 'put',
          takes: [
            {
              id: 'put-keeps-place',
              path: 'blobs/cache.py',
              read: ['blobs/cache.py'],
              say: '`put` is last, and the README has the most rules for it. A cache with capacity 0 stores nothing, so it returns at once. A new path into a full cache drops every expired entry first, and only if it is still full does the least recently used one go. A path that is already cached skips all of that. Its new entry takes the place of the old one, with a fresh TTL.',
              why: 'Store an entry, and make room only for a new path.',
              edits: putEdits(`    now = self.clock.now()
    if path not in self._entries and len(self._entries) >= self.capacity:
        self._drop_expired(now)
        if len(self._entries) >= self.capacity:
            self._evict_lru()
    self._entries[path] = _Entry(props, now + self.ttl)`),
              flawed: true,
              theme: 'caching',
              culprit: 'self._entries[path] = _Entry(props, now + self.ttl)',
              note: 'A put has to make the path the most recently used. Writing to a key an `OrderedDict` already has keeps its old place, so with `logs/a` and `logs/b` cached, putting `logs/a` again leaves it next in line to be evicted.',
            },
            {
              id: 'put-pops-first',
              path: 'blobs/cache.py',
              read: ['README.md', 'blobs/cache.py'],
              say: 'Writing to a key that is already there does not move it, so a put left its path where it was in the order. I take the old entry out first now, so the new one always lands at the recent end. That also frees the room a cached path needs, so one check is enough: a full cache drops its expired entries, then the least recently used one.',
              why: 'Take the old entry out first, so a put is always the most recent.',
              edits: popFirst('        self._evict_lru()'),
              flawed: true,
              theme: 'caching',
              culprit: 'self._evict_lru()',
              note: 'Dropping the expired entries can make room, and this evicts all the same. In a cache for two with a TTL of 30, put `logs/a`, then `logs/b` ten seconds later. At second 30 a new path drops `logs/a`, which has expired, and then `logs/b`, which is still live. With both expired it crashes.',
            },
            {
              id: 'put',
              path: 'blobs/cache.py',
              read: ['blobs/cache.py'],
              say: 'Dropping the expired entries can already make room, and the last version evicted a live one all the same. `put` checks again now, and the least recently used entry goes only if the cache is still full. The rest stays: the old entry comes out first, so putting a cached path again evicts nothing and makes it the most recently used.',
              why: 'Evict only if the cache is still full once the expired are gone.',
              edits: PUT,
              flawed: false,
              note: 'Expired entries go before a live one, and a live one goes only if the cache is still full. A new path and a cached one both end up most recently used, with a fresh TTL.',
            },
            {
              id: 'put-again',
              path: 'blobs/cache.py',
              read: [],
              say: 'Every README rule for `put` has its lines here. Capacity 0 returns at once. A new path into a full cache drops the expired entries, then evicts one only if it is still full. A path that is already cached comes out first, so it evicts nothing. Either way the entry goes in last, as the most recently used, with a fresh TTL. Same edit.',
              why: 'Evict only if the cache is still full once the expired are gone.',
              edits: PUT,
              flawed: false,
              note: 'The same edit as before, and it was right the first time.',
            },
          ],
        },
      ],
      done: 'The Stage 2 tests pass. `python main.py --cache` prints one hit and one miss.',
    },
  ],
}
