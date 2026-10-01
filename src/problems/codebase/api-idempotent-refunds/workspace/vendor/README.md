# vendor/

**Do not edit anything in this folder.**

This is a fake copy of the Payments API that runs inside the same process as
your code, so the refund job can be built and tested without a network or a
real card. It plays the part of a third party service: you read its docs, you
call it, you do not change it.

The grader runs your code against its own untouched copy of this folder.
Editing it here can only make your local runs disagree with your grade.

```
__init__.py    exports Sandbox, Transport, Response, TransportTimeout, ...
sandbox.py     Sandbox: one server, one clock and one transport, wired together
transport.py   Transport.request(...) -> Response, Transport.sleep(seconds)
server.py      the API: charges, refunds, idempotency keys, errors
chaos.py       the seeded failures a chaos sandbox injects
clock.py       VirtualClock: time only moves when someone sleeps on it
```

## The two things your client uses

```python
response = transport.request("POST", "/v1/refunds", headers={...}, json={...})
response.status     # 200
response.headers    # {"Request-Id": "req_000001", "Content-Type": "application/json"}
response.json       # the parsed body, or None if it was not JSON

transport.sleep(3)  # wait 3 seconds of sandbox time
```

`transport.request` raises `TransportTimeout` when no answer arrives within
`transport.timeout` seconds (10). Any HTTP status, error or not, comes back as
a `Response`.

There is no real network and no real waiting. `transport.sleep` moves the
sandbox clock forward and returns at once. `time.sleep` would block the real
process and the sandbox would never notice, so it is never the right call.

## Chaos

`Sandbox(seed=..., chaos=0.3)` makes about 30% of refund requests fail. Some
fail before the server does anything (429, 500, 503, or a timeout on the way
in). Others fail after the refund has been made: the answer is a 502, or it
never arrives at all. From the client's side those look exactly like the
first kind. That is the point.

The same seed always fails the same requests, so a run you saw once you can
see again.

`sandbox.audit()` prints what the server actually did to each charge, which
is the thing to check after a run.
