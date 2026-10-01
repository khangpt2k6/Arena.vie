"""The wire between a client and the fake API.

A real client would use an HTTP library. The sandbox has no network, so the
client calls Transport.request instead, which hands the request to the server
running in this process and returns what it answered. Everything that crosses
goes through JSON on the way, the way it would over HTTP, so neither side can
keep a reference to the other's objects.
"""

import json as _json
from dataclasses import dataclass


class TransportTimeout(Exception):
    """No response arrived within the timeout.

    The request may or may not have reached the server, and the server may or
    may not have acted on it. There is no way to tell from here.
    """


class SimulatedCrash(BaseException):
    """The process running the client died at this point.

    Raised by a transport armed with crash_after(). It is a BaseException so
    that `except Exception` does not catch it, just as no except clause
    catches a real crash.
    """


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
    """One request as the server received it, and what it answered.

    `status` is None when the response never arrived (a timeout).
    """

    at: float
    method: str
    path: str
    params: dict
    headers: dict
    body: object
    status: object
    code: object
    response_headers: dict


class Transport:
    """Sends requests to the sandbox server and keeps a log of every one."""

    def __init__(self, server, clock, timeout=10):
        self._server = server
        self._clock = clock
        self.timeout = timeout
        self.calls = []
        self._crash_in = None

    def now(self):
        """Seconds on the sandbox clock."""
        return self._clock.now()

    def sleep(self, seconds):
        """Wait on the sandbox clock. Use this, never time.sleep."""
        self._clock.sleep(seconds)

    def crash_after(self, requests):
        """Kill the client right after the server handles the `requests`-th request from now.

        The server has done its work by then, the client never sees the
        answer, and SimulatedCrash is raised. Used by tests.
        """
        self._crash_in = requests

    def request(self, method, path, headers=None, params=None, json=None):
        """Send one HTTP request and return the Response.

        method   "GET" or "POST"
        path     starts with "/", for example "/v1/refunds"
        headers  dict of header name to value
        params   query string as a dict. Values are sent as strings.
        json     request body, anything JSON can encode

        Raises TransportTimeout when no response arrives within
        `self.timeout` seconds. The clock moves on by the timeout first.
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
                code="timeout" if status is None else (error.get("code") if isinstance(error, dict) else None),
                response_headers=dict(response_headers),
            )
        )

        if self._crash_in is not None:
            self._crash_in -= 1
            if self._crash_in <= 0:
                self._crash_in = None
                raise SimulatedCrash("the client crashed after request %d" % len(self.calls))

        if status is None:
            self._clock.advance(self.timeout)
            raise TransportTimeout("%s %s: no response after %ss" % (method, path, self.timeout))
        return Response(status, dict(response_headers), answer)


def _query_value(value):
    if isinstance(value, bool):
        return "true" if value else "false"
    return str(value)
