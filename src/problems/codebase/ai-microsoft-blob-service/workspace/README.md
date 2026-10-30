# Blob Storage Service

You are given a small in-memory blob store in the style of a cloud object
store. Clients upload blobs into containers and read them back, and ETags let
a client write only if nobody changed the blob since it read it. A metadata
cache sits in front of the store for the most common call, reading a blob's
properties.

There are three stages. Do them in order. Each stage's tests assume the
earlier stages are done.

## Working with the assistant

The assistant panel has two modes. Chat reads the files you share and answers;
it cannot edit files or run commands. Agent reads files, runs `pytest` and
proposes whole-file edits, and an edit lands only when you press Accept.

- Give the agent one small task at a time: one bug, one method, one rule.
  Share the failing test, the code it calls and the README section for that
  stage, not this whole README.
- Read every diff before you accept it. Never let it edit the tests.
- Run `pytest` after every change. A stage is done when its tests pass, not
  when the code looks right.
- Be ready to explain any line the assistant wrote, and why it is in that
  file. This README and the docstrings are the spec. If the assistant and the
  spec disagree, the spec wins.

## Setup

Everything here uses the Python standard library. There is nothing to install.

```
pytest                        # every visible test
pytest -k stage1              # one stage at a time
python main.py                # upload, read back, list, one refused write
python main.py --cache        # also two HEADs through the cache (stage 2)
python main.py --lease        # also lease a blob (stage 3)
```

## Project layout

| Path | What it holds |
| --- | --- |
| `config/service.json` | cache size and TTL, containers made at startup |
| `blobs/app.py` | `build_service()`: the service wired from the config |
| `blobs/service.py` | `BlobService`: the calls a client makes |
| `blobs/store.py` | `BlobStore`: the source of truth |
| `blobs/cache.py` | `MetadataCache`: recent properties, LRU with a TTL |
| `blobs/conditions.py` | `check_write()`: `if_match`, `if_none_match` |
| `blobs/etag.py` | `EtagSource`, `same_etag()` |
| `blobs/models.py`, `names.py` | `BlobProperties`, `blob_path()`, `split_path()` |
| `blobs/clock.py`, `errors.py` | `ManualClock`; every error with its HTTP status |

## How the service works

Time is whole seconds from an injected clock. Nothing reads the wall clock.

A blob lives at a path, `container/name`. Every write (`put_blob`,
`set_metadata`) makes a new version with a new ETag, and `last_modified`
becomes the current second. ETags are quoted, opaque strings; compare them
with `same_etag()`. Every error is a `StorageError` with a `status` (HTTP) and
a `code` (the class name).

`put_blob`, `set_metadata` and `delete_blob` take `if_match`; `put_blob` also
takes `if_none_match`. They are checked before anything changes, so a refused
write changes nothing.

| Condition | Goes ahead when | Otherwise |
| --- | --- | --- |
| `if_match=etag` | the blob exists and is at that ETag | `ConditionNotMet` (412) |
| `if_match="*"` | the blob exists | `ConditionNotMet` (412) |
| `if_none_match="*"` | the blob does not exist | `BlobAlreadyExists` (409) |
| `if_none_match=etag` | the blob is missing or at another ETag | `ConditionNotMet` (412) |

## Stage 1: fix a lost update

> Our deploy tool reads `deploy/settings.json`, edits it and writes it back
> with `if_match`. Twice this week two deploys raced, and the slower one
> silently overwrote the faster one's change. Its log shows it sent an ETag
> that was already out of date, and the service took the write anyway. On
> days when the two edits changed the file's size, the stale write was
> refused, as it should be.

`test_stage1_racing_deploys_lose_no_update` reproduces the report. Fix the bug
where it starts, not where it shows up. More than one write gets its ETag the
same way, so a patch inside `put_blob` does not count as a fix.

## Stage 2: finish the metadata cache

`blobs/cache.py` is half written. Implement `get`, `put`, `invalidate` and
`invalidate_container`. Keys are paths from `blob_path()`. The helpers at the
bottom of the class are already right; use them.

- An entry put at second `t` is served through `t + ttl - 1` and is expired
  from `t + ttl` on.
- `get` of a live entry returns its properties, counts a hit and makes it the
  most recently used. It does not extend its life. A missing or expired path
  returns `None` and counts a miss.
- `put` of a path already cached replaces the value, restarts its TTL and
  makes it the most recently used. It never evicts anything.
- `put` of a new path into a full cache first drops every expired entry. Only
  if the cache is still full does it evict the least recently used entry.
  Expired entries never count toward `capacity`.
- A cache with `capacity` 0 stores nothing.
- `invalidate_container(name)` forgets every blob in that container and none
  in any other.
- An eviction is an entry dropped to make room. Expiry and invalidation are
  not evictions, and invalidation is not a miss.

`get_properties` already reads through the cache, but nothing tells the
cache when a blob changes. Make `put_blob`, `set_metadata`, `delete_blob` and
`delete_container` drop the entries they make stale. Do it in the service:
the store knows nothing about the cache, and should stay that way.

## Stage 3: blob leases

A lease is a lock on one blob that runs out by itself. While a blob is
leased, only the holder of the lease id can change or delete it. Add these to
`BlobService`, keep lease state in a new `blobs/leases.py`, and do not rewrite
the store.

```
acquire_lease(container, name, duration) -> str           # the new lease id
renew_lease(container, name, lease_id) -> None
release_lease(container, name, lease_id) -> None
break_lease(container, name, break_period=None) -> int    # seconds until free
```

Add a `lease_id: str | None = None` keyword to `put_blob`, `set_metadata` and
`delete_blob`, and these `StorageError` subclasses to `blobs/errors.py`:

| Error | Status | Raised when |
| --- | --- | --- |
| `InvalidLeasePeriod` | 400 | a duration or break period is out of range |
| `LeaseAlreadyPresent` | 409 | acquiring a blob that is leased |
| `LeaseNotPresent` | 409 | there is no lease to renew, release or break |
| `LeaseIdMismatch` | 409 | renew or release with another lease's id |
| `LeaseBroken` | 409 | renewing a lease that is breaking or broken |
| `LeaseRequired` | 412 | a write with no lease id on a leased blob |
| `LeaseNotHeld` | 412 | a write with a lease id that does not hold the blob |

1. `duration` is 15 to 60 seconds, or -1 for never. A lease acquired at
   second `t` is active through `t + duration - 1`. A blob is leased while its
   lease is active or breaking. Each blob keeps only its most recent lease.
2. A lease call checks its arguments, then that the blob exists, then the lease.
3. `acquire_lease` on a leased blob raises. Otherwise it returns a new id, one
   no lease in this service has had.
4. Renew and release check that the blob has a lease, then that `lease_id` is
   it. Renewing a lease that was ever broken raises. Otherwise renew runs a full
   duration from now, even after expiry if nobody leased the blob since.
   Release ends the lease at once, in any state.
5. `break_lease` needs no id; the blob must be leased. The lease stays
   breaking for `break_period` (0 to 60), cut to the time it has left. With no
   period, a fixed lease breaks when it would expire and an infinite one at
   once. A second break never makes it end later. Returns the seconds until
   the blob is free.
6. A write to a leased blob needs its lease id. An id that is not the active
   lease, even on a blob that is not leased, is refused. The lease is checked
   before `if_match` and `if_none_match`.
7. Overwriting with the lease id keeps the lease. Deleting a blob or its
   container ends it. Lease calls never change the ETag or `last_modified`.

## Rules

- Do not change the signatures of existing functions and classes, except to
  add `lease_id` in stage 3.
- Do not edit the tests to make them pass.
- Standard library only. Time comes from the injected clock.

## How you are graded

Hidden tests call the service and its modules directly, stage by stage:
ETags on every write path, cache boundaries and eviction order, and the exact
error and status for each lease rule. The tests in `tests/` are a subset.
