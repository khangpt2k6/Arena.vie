# Profile Cache

A profile service with a least recently used (LRU) cache in front of a slow
database. Three bug reports came in from the team that runs it. Find the
cause of each one and fix it without breaking anything that works today.

## Setup

The environment is ready. Everything used here is in the Python standard
library, so there is nothing to install.

```
python main.py     # replay some traffic and count database reads
pytest             # run the tests in tests/
```

## Project layout

```
cache/linked_list.py   Node, RecencyList: a doubly linked list with a sentinel at each end
cache/lru.py           LRUCache
profiles/store.py      ProfileStore: reads through the cache, counts database reads
main.py                replays sample traffic
tests/test_lru.py      tests you can run with pytest
```

## How the cache should behave

The cache orders its keys from most recently used to least recently used. A
key becomes the most recently used key when `put` stores it and when `get`
finds it. A `get` that misses does not change the order.

`get(key)`

- Return the stored value, or `-1` if the key is not in the cache.
- A hit makes `key` the most recently used key and adds 1 to `hits`.
- A miss adds 1 to `misses`.

`put(key, value)`

- If `key` is already in the cache, replace its value and make it the most
  recently used key. Nothing is evicted.
- If the capacity is 0, store nothing. A capacity of 0 turns caching off.
- If the cache is full, first evict the least recently used key and add 1 to
  `evictions`.
- Then store `key` as the most recently used key.

The rest:

- `size()` returns the number of keys in the cache.
- `keys()` returns every key, most recently used first.
- `stats()` returns `{"hits": int, "misses": int, "evictions": int}`.

## Bug reports

### 1. Popular profiles keep getting reloaded

> Ana's profile is read on almost every request, but the database logs show it
> being loaded again and again. It looks like the cache evicts it as if nobody
> had read it.

`test_a_read_keeps_a_key_fresh` reproduces this report. Once the cache works,
`python main.py` prints `11 requests, 6 database reads`.

### 2. Capacity 0 still caches

> We set the capacity to 0 in staging to turn the cache off. One profile still
> got cached.

### 3. Crash after a while

> After running for a while the service crashed with
> `AttributeError: 'NoneType' object has no attribute 'next'`.

There are no tests for reports 2 and 3 yet.

## Your task

Fix the three bugs in the code, not in the tests. Change only what is needed.

Some bugs hide others: a fix can leave a test failing until another bug is
fixed too.

## How you are graded

Hidden tests call `LRUCache` and `ProfileStore` directly and check every
return value of `get`, `size`, `keys` and `stats`, and the database read count.
Some of them already pass on the code you were given and must still pass after
your fix. The tests in `tests/` are a subset of them.
