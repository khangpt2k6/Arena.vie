# vendor/

**Do not edit anything in this folder.**

This is a fake copy of the Orders API that runs inside the same process as
your code, so the client can be built and tested without a network. It plays
the part of a third party service: you read its docs, you call it, you do not
change it.

The grader runs your client against its own untouched copy of this folder.
Editing it here can only make your local runs disagree with your grade.

```
__init__.py    exports Sandbox, Transport, Response, Call, VirtualClock
sandbox.py     Sandbox: one server, one clock and one transport, wired together
transport.py   Transport.request(...) -> Response, Transport.sleep(seconds)
server.py      the API: routes, tokens, pagination, errors
chaos.py       the seeded 429s and 5xx a chaos sandbox injects
clock.py       VirtualClock: time only moves when someone sleeps on it
```

## The two things your client uses

```python
response = transport.request("GET", "/v1/orders", headers={...}, params={...})
response.status     # 200
response.headers    # {"Request-Id": "req_000001", "Content-Type": "application/json"}
response.json       # the parsed body, or None if it was not JSON

transport.sleep(3)  # wait 3 seconds of sandbox time
```

There is no real network and no real waiting. `transport.sleep` moves the
sandbox clock forward and returns at once. `time.sleep` would block the real
process and the sandbox would never notice, so it is never the right call.

## Chaos

`Sandbox(seed=..., chaos=0.3)` makes about 30% of API requests fail with a
429 or a 5xx. The same seed always fails the same requests, so a failure you
see once you can see again by rerunning with that seed.
