# Refund Runner

Support collects refund requests all week. On Fridays their tool exports
them to a CSV, and this job sends each one to our payment provider's
Payments API and writes a reconciliation report for finance.

Last Friday the API had a bad hour, the job retried, and some customers were
refunded twice. Finance found out from the bank statement. This week the job
has to be safe to retry, and safe to run again from the top after a crash.

The API is documented in `API.md`. Read the section on idempotency first.

There is no network here. `vendor/` holds a fake copy of the API that runs in
this process, with a clock that only moves when your code sleeps on it. Its
failures are seeded, so the same seed fails the same requests every time.

## Setup

Everything is in the Python standard library, so there is nothing to install.

```
python main.py         # run data/refunds.csv against a flaky sandbox (seed 7)
python main.py 21      # the same with seed 21, so other requests fail
pytest                 # run the tests in tests/
```

`main.py` ends with `sandbox.audit()`: what the server actually did to each
charge. Compare it with the report. If they disagree, the report is wrong.

## Project layout

```
API.md                 the Payments API docs. Read these first
main.py                demo: runs the CSV, prints the report and the audit
data/refunds.csv       this week's export from the support tool
refunds/client.py      PaymentsClient: get_charge, create_refund       (unfinished)
refunds/job.py         idempotency_key_for, run_refunds                 (unfinished)
refunds/report.py      RowResult, Report: to_csv, render, summary      (summary unfinished)
refunds/csvfile.py     RefundRequest, read_requests
refunds/retry.py       RetryPolicy: max_attempts and the backoff schedule
refunds/errors.py      ApiError, with from_response and timeout
vendor/                the fake API. Do not edit (see vendor/README.md)
tests/                 tests you can run with pytest
```

A client is built from a transport and the API key:

```python
from vendor import Sandbox

sandbox = Sandbox(seed=7, chaos=0.3)
client = PaymentsClient(sandbox.transport, sandbox.api_key)
```

`transport.request(...)` returns a `Response` with `status`, `headers` and
`json`. It never raises for an HTTP error, but it raises
`vendor.TransportTimeout` when no answer arrives in time.
`transport.sleep(seconds)` waits on the sandbox clock.

## Your task

### 1. `PaymentsClient.create_refund`: send safely

`create_refund(charge, amount, idempotency_key=None, reason=...)` posts one
refund and returns the refund object. Today it only survives a 5xx, and it
does even that unsafely. Make it work like this:

- Every send of one call carries the same `Idempotency-Key` header: the one
  passed in, or, if none was passed, one key made for the whole call.
- A timeout, a 429 and a 5xx are failed sends, and the request is sent again:
  - after a 429, wait exactly the number of seconds in `Retry-After`
  - after a 5xx or a timeout, wait `policy.backoff(n)` seconds
- `n` is the number of failed sends of this call so far, starting at 1, all
  three kinds counted together.
- After `policy.max_attempts` failed sends, raise `ApiError`: built from the
  last response with `ApiError.from_response`, or `ApiError.timeout()` if the
  last send timed out. Do not wait after that last one.
- Any other 4xx (400, 404, 409, ...) is a final answer. Raise `ApiError` at
  once and never send it again.
- Wait with `transport.sleep(seconds)`. Never call `time.sleep`.
- Header values are strings. `Retry-After` is `"3"`, not `3`.

### 2. `idempotency_key_for(request)` in `refunds/job.py`

Return the `Idempotency-Key` for one row of the CSV.

- The same refund request always gets the same key: on every send, on every
  run of the job, in every process, on any machine.
- Two different `request_id`s never share a key, even when everything else
  in their rows is the same.
- One `request_id` is one refund, ever. If a row comes back with the same
  `request_id` but a different charge, amount or reason, the API has to be
  able to tell, and answer 409.
- A key is a string of 1 to 255 characters.

### 3. `run_refunds(client, requests)` in `refunds/job.py`

Send the requests in file order and return a `Report` with one `RowResult`
per row, in the same order. Each row gets one status and one detail:

| What happened | status | detail |
|---|---|---|
| The API returned a refund | `refunded` | the refund id, for example `re_0004` |
| 409 `idempotency_conflict` | `conflict` | `idempotency_conflict` |
| Any other 4xx | `rejected` | the error code, for example `amount_too_large` |
| `create_refund` gave up | `failed` | the last status, for example `503`, or `timeout` |
| The `request_id` already appeared earlier in this file | `duplicate` | empty |

- Send every row with the key from `idempotency_key_for`.
- A duplicate row is not sent at all, whatever its other columns say.
- One row's failure never stops the job. Every row gets a result.

A `failed` row may or may not have been refunded: its last send may have gone
through and only the answer been lost. That is all right. Running the job
again settles it, and that is only safe because the keys from task 2 survive
a rerun.

### 4. `Report.summary()` in `refunds/report.py`

Return a dict with one key per status in `STATUSES`, counting the rows with
that status (0 if none), plus `refunded_cents`: the sum of `amount` over the
`refunded` rows.

```python
{"refunded": 9, "rejected": 5, "conflict": 0, "duplicate": 1, "failed": 0, "refunded_cents": 39000}
```

That is the summary for `data/refunds.csv` on a good day.

## Rules

- Do not edit anything in `vendor/`.
- Do not change the signatures of existing functions and classes.
- Do not change `RowResult`, `Report.to_csv` or `Report.render`.

## How you are graded

Hidden tests build their own sandboxes from the grader's own copy of
`vendor/` and run your code against them. They check the report, and they
check what the server actually did:

- no row is ever refunded twice, across several chaos seeds where answers get
  lost after the refund was made
- every refund request carries the row's key, the same on every send
- the job is killed partway through, then run again from the top on the same
  account, and every row still ends up refunded once with the right report
- a row corrected after it was refunded comes back as a conflict
- no 4xx is sent twice, `Retry-After` is respected, and the time slept is
  exact

The tests in `tests/` are a subset of them.
