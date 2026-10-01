"""The wire between a client and the fake API.

A real client would use an HTTP library. The sandbox has no network, so the
client calls Transport.request instead, which hands the request to the server
running in this process and returns what it answered. Everything that crosses
goes through JSON on the way, the way it would over HTTP, so neither side can
keep a reference to the other's objects.
"""

import json as _json
from dataclasses import dataclass


@dataclass(frozen=True)
class Response:
    """What the API answered.

    `headers` maps header names to strings, exactly as sent. `json` is the
    parsed body, or None when the body was not JSON (a 502 from the load
    balancer has an HTML body).
    """

    status: int
    headers: dict
    json: object


@dataclass(frozen=True)
class Call:
    """One request as the server received it, and what it answered."""

    at: float
    method: str
    path: str
    params: dict
    headers: dict
    body: object
    status: int
    code: object
    response_headers: dict


class Transport:
    """Sends requests to the sandbox server and keeps a log of every one."""

    def __init__(self, server, clock):
        self._server = server
        self._clock = clock
        self.calls = []

    def now(self):
        """Seconds on the sandbox clock."""
        return self._clock.now()

    def sleep(self, seconds):
        """Wait on the sandbox clock. Use this, never time.sleep."""
        self._clock.sleep(seconds)

    def request(self, method, path, headers=None, params=None, json=None):
        """Send one HTTP request and return the Response.

        method   "GET" or "POST"
        path     starts with "/", for example "/v1/orders"
        headers  dict of header name to value
        params   query string as a dict. Values are sent as strings.
        json     request body, anything JSON can encode
        """
        method = str(method).upper()
        if not isinstance(path, str) or not path.startswith("/"):
            raise ValueError("path must be a string starting with '/', got %r" % (path,))
        if "?" in path:
            raise ValueError("put the query string in params=, not in the path")
        sent_headers = {str(name): str(value) for name, value in (headers or {}).items()}
        sent_params = {
            str(name): _query_value(value)
            for name, value in (params or {}).items()
            if value is not None
        }
        body = None if json is None else _json.loads(_json.dumps(json))

        at = self._clock.now()
        status, response_headers, answer = self._server.handle(
            method, path, dict(sent_headers), dict(sent_params), body
        )
        answer = None if answer is None else _json.loads(_json.dumps(answer))
        error = answer.get("error") if isinstance(answer, dict) else None
        self.calls.append(
            Call(
                at=at,
                method=method,
                path=path,
                params=sent_params,
                headers=sent_headers,
                body=body,
                status=status,
                code=error.get("code") if isinstance(error, dict) else None,
                response_headers=dict(response_headers),
            )
        )
        return Response(status, dict(response_headers), answer)


def _query_value(value):
    if isinstance(value, bool):
        return "true" if value else "false"
    return str(value)
