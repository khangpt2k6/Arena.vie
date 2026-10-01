# Orders Sync

We sell through a commerce platform that keeps our orders, and we keep a copy
of them in our own store for reporting. `shopsync` pulls new orders from the
platform's Orders API into that store.

The API is documented in `API.md`. Like any real API it rate limits you,
fails now and then, and expires your access token while you are using it.

There is no network here. `vendor/` holds a fake copy of the API that runs in
this process, with a clock that only moves when your code sleeps on it. Its
failures are seeded, so the same seed fails the same requests every time.

## Setup

Everything is in the Python standard library, so there is nothing to install.

```
python main.py         # sync a sandbox account with chaos on (seed 7)
python main.py 21      # the same with seed 21, so other requests fail
pytest                 # run the tests in tests/
```

## Project layout

```
API.md                 the Orders API docs. Read these first
main.py                demo: syncs about 2,400 orders through a flaky sandbox
shopsync/client.py     OrdersClient: request, get_order, list_orders   (unfinished)
shopsync/sync.py       sync_orders(client, store, since)               (unfinished)
shopsync/auth.py       TokenSource: fetches and keeps the access token
shopsync/retry.py      RetryPolicy: max_attempts and the backoff schedule
shopsync/errors.py     ApiError, AuthError
shopsync/store.py      OrderStore: our local copy of the orders
vendor/                the fake API. Do not edit (see vendor/README.md)
tests/                 tests you can run with pytest
```

A client is built from a transport and the API credentials:

```python
from vendor import Sandbox

sandbox = Sandbox(seed=7, orders=40, chaos=0.3)
client = OrdersClient(sandbox.transport, sandbox.client_id, sandbox.client_secret)
```

`transport.request(...)` returns a `Response` with `status`, `headers` and
`json`. It never raises for an HTTP error: a 503 is a `Response` like any
other. `transport.sleep(seconds)` waits on the sandbox clock.

## Your task

### 1. Errors and retries in `OrdersClient.request`

`request(method, path, params=None)` sends one API request and returns the
JSON body of the 2xx response. Today it sends once and raises on anything
else. Make it handle every response like this:

| Response | What to do |
|---|---|
| 2xx | Return `response.json`. |
| 401 with code `token_expired` | Get a new token with `TokenSource.refresh()`, then send the same request again with it. |
| 401 with any other code | Raise `AuthError`. Do not refresh. |
| 401 on the send right after a refresh | Raise `AuthError`. A token fetched a moment ago being refused will not get better. |
| 429 | Wait exactly the number of seconds in the `Retry-After` header, then send again. |
| 500, 502, 503, any 5xx | Wait `policy.backoff(n)` seconds, then send again. |
| any other 4xx (400, 404, 409, ...) | Raise `ApiError` at once. Never retry it. |

- `n` is the number of failed sends of this request so far, starting at 1.
  429s and 5xx both count as failed sends. A 401 does not.
- After `policy.max_attempts` failed sends, raise `ApiError` for the last
  response. Do not wait after that last one.
- With the default `RetryPolicy` that is at most 5 failed sends, and a run of
  5xx waits 1, 2, 4 and 8 seconds between them.
- Wait with `transport.sleep(seconds)`. Never call `time.sleep`.
- Header values are strings. `Retry-After` is `"3"`, not `3`.
- A 502 comes from the load balancer and has no JSON body, so
  `response.json` is `None`.
- `ApiError.from_response(response)` builds an error with the status and the
  error code of a response. It works on `AuthError` too.

### 2. Pagination in `OrdersClient.list_orders`

`list_orders(since)` returns every order created at or after `since` (a Unix
timestamp), oldest first, as one list. Today it returns the first page only.

- Ask for pages of `PAGE_SIZE` (100), the largest the API allows.
- Let the API do the filtering: send `since` as `created[gte]`.
- Follow the cursor the way `API.md` describes until `has_more` is false.
- Never ask for the same page twice. A page that failed and was sent again
  counts once, when it finally comes back.

### 3. `sync_orders(client, store, since)` in `shopsync/sync.py`

Copy every order from `client.list_orders(since)` into `store` with
`store.upsert(order)`, and return a `SyncResult`:

- `inserted`, `updated`, `unchanged`: how many times `upsert` returned each.
- `next_since`: the largest `created` among the orders read, or `since` when
  there were none. The next run passes it back in as `since`.

## Rules

- Do not edit anything in `vendor/`.
- Do not change the signatures of existing functions and classes.
- `TokenSource` does not track expiry, and the client should not either. Use
  a token until the API answers 401 `token_expired`. Do not fetch a token per
  request.

## How you are graded

Hidden tests build their own sandboxes from the grader's own copy of
`vendor/` and call your client and `sync_orders` directly. Besides the values
returned, they read the sandbox's request log and clock, so they also check
how you got there:

- the exact requests sent: no page fetched twice, no 4xx retried, no extra
  token requests, nothing sent before a `Retry-After` was up
- the exact time slept, to the second
- several chaos seeds where 429s, 5xx and token expiry all happen in one sync

The tests in `tests/` are a subset of them.
