"""The Orders API, running in this process. API.md is its documentation.

The server checks, in this order: the route, the access token, the rate limit,
then the seeded failures from chaos.py, and only then does the real work. A
request that is turned away early does not count as an arrival in chaos.py,
so it does not change which later requests fail.
"""

import math

from .chaos import Chaos, unit

BASE_TIME = 1767225600  # 2026-01-01 00:00:00 UTC
DEFAULT_LIMIT = 10
MAX_LIMIT = 100
LIST_PARAMS = ("limit", "starting_after", "created[gte]")
ORDER_STATUSES = ("paid", "paid", "fulfilled", "fulfilled", "refunded")


def generate_orders(seed, count):
    """`count` orders, oldest first. The same seed gives the same orders."""
    orders = []
    created = BASE_TIME
    for index in range(1, count + 1):
        created += 60 + int(unit(seed, "gap", index) * 1740)
        orders.append(
            {
                "id": "ord_%04d" % index,
                "object": "order",
                "created": created,
                "amount": 500 + int(unit(seed, "amount", index) * 19500),
                "currency": "usd",
                "status": ORDER_STATUSES[int(unit(seed, "status", index) * len(ORDER_STATUSES))],
            }
        )
    return orders


def _error(status, kind, code, message, param=None):
    error = {"type": kind, "code": code, "message": message}
    if param is not None:
        error["param"] = param
    return status, {"error": error}, {}


def _header(headers, name):
    """Header lookup that ignores case, the way HTTP does."""
    wanted = name.lower()
    for key, value in headers.items():
        if key.lower() == wanted:
            return value
    return None


class OrdersServer:
    def __init__(self, clock, seed, orders, chaos, token_ttl, client_id, client_secret):
        self._clock = clock
        self._client_id = client_id
        self._client_secret = client_secret
        self._ttl = token_ttl
        self._orders = generate_orders(seed, orders)
        self._chaos = Chaos(seed, chaos)
        self._tokens = {}
        self._revoked = set()
        self._blocked_until = None
        self._served = 0
        self.tokens_issued = 0
        self.early_retries = 0

    # ------------------------------------------------------------ for tests

    @property
    def orders(self):
        """Every order on the account, oldest first."""
        return [dict(order) for order in self._orders]

    def orders_since(self, since):
        """What a correct list_orders(since) returns."""
        return [dict(order) for order in self._orders if order["created"] >= since]

    def fail_next(self, status, times=1, path=None, retry_after=1):
        """Fail the next `times` API requests (only to `path`, if given) with `status`."""
        self._chaos.force(status, times=times, path=path, retry_after=retry_after)

    def update_order(self, order_id, **changes):
        for order in self._orders:
            if order["id"] == order_id:
                order.update(changes)
                return
        raise KeyError(order_id)

    def revoke_tokens(self):
        """Every token issued so far stops working, as if an admin revoked them."""
        self._revoked.update(self._tokens)

    # ------------------------------------------------------------ the wire

    def handle(self, method, path, headers, params, body):
        self._served += 1
        status, answer, extra = self._route(method, path, headers, params, body)
        response_headers = {"Request-Id": "req_%06d" % self._served}
        if answer is not None:
            response_headers["Content-Type"] = "application/json"
        else:
            response_headers["Content-Type"] = "text/html"
        response_headers.update(extra)
        return status, response_headers, answer

    def _route(self, method, path, headers, params, body):
        if path == "/oauth/token":
            if method != "POST":
                return _error(405, "invalid_request_error", "method_not_allowed", "Use POST /oauth/token.")
            return self._issue_token(body)
        if path != "/v1/orders" and not path.startswith("/v1/orders/"):
            return _error(404, "invalid_request_error", "route_not_found", "Unrecognized request URL (%s %s)." % (method, path))
        if method != "GET":
            return _error(405, "invalid_request_error", "method_not_allowed", "%s is not allowed on %s." % (method, path))

        denied = self._authenticate(headers)
        if denied:
            return denied
        limited = self._rate_limited()
        if limited:
            return limited
        fault = self._chaos.draw(method, path, params)
        if fault:
            return self._fault(*fault)

        if path == "/v1/orders":
            return self._list(params)
        return self._retrieve(path[len("/v1/orders/"):])

    def _issue_token(self, body):
        if not isinstance(body, dict) or body.get("grant_type") != "client_credentials":
            return _error(400, "invalid_request_error", "unsupported_grant_type", "grant_type must be client_credentials.", "grant_type")
        if body.get("client_id") != self._client_id or body.get("client_secret") != self._client_secret:
            return _error(401, "authentication_error", "invalid_client", "Unknown client_id or wrong client_secret.")
        self.tokens_issued += 1
        token = "tok_%04d" % self.tokens_issued
        self._tokens[token] = self._clock.now() + self._ttl
        return 200, {"access_token": token, "token_type": "bearer", "expires_in": self._ttl}, {}

    def _authenticate(self, headers):
        value = _header(headers, "Authorization")
        if not value:
            return _error(401, "authentication_error", "missing_token", "No access token. Send Authorization: Bearer <token>.")
        scheme, _, token = value.partition(" ")
        if scheme != "Bearer" or token not in self._tokens or token in self._revoked:
            return _error(401, "authentication_error", "invalid_token", "The access token is not valid.")
        if self._clock.now() >= self._tokens[token]:
            return _error(401, "authentication_error", "token_expired", "The access token has expired. Get a new one.")
        return None

    def _rate_limited(self):
        now = self._clock.now()
        if self._blocked_until is None or now >= self._blocked_until:
            return None
        # Coming back before Retry-After has passed. A real API counts this
        # against you too, so it answers 429 again.
        self.early_retries += 1
        wait = max(1, math.ceil(self._blocked_until - now))
        status, answer, _ = _error(429, "rate_limit_error", "rate_limited", "Too many requests. Retry after %d seconds." % wait)
        return status, answer, {"Retry-After": str(wait)}

    def _fault(self, status, retry_after):
        if status == 429:
            self._blocked_until = self._clock.now() + retry_after
            code, answer, _ = _error(429, "rate_limit_error", "rate_limited", "Too many requests. Retry after %d seconds." % retry_after)
            return code, answer, {"Retry-After": str(retry_after)}
        if status == 502:
            return 502, None, {}
        if status == 503:
            return _error(503, "api_error", "service_unavailable", "The service is temporarily unavailable.")
        if status >= 500:
            return _error(status, "api_error", "internal_error", "Something went wrong on our end.")
        return _error(status, "invalid_request_error", "forced_error", "Failed on purpose by the sandbox.")

    def _list(self, params):
        unknown = sorted(name for name in params if name not in LIST_PARAMS)
        if unknown:
            return _error(400, "invalid_request_error", "parameter_unknown", "Received unknown parameter: %s." % unknown[0], unknown[0])
        try:
            limit = int(params.get("limit", DEFAULT_LIMIT))
        except ValueError:
            return _error(400, "invalid_request_error", "parameter_invalid", "limit must be an integer.", "limit")
        if not 1 <= limit <= MAX_LIMIT:
            return _error(400, "invalid_request_error", "parameter_invalid", "limit must be between 1 and %d." % MAX_LIMIT, "limit")

        rows = self._orders
        if "created[gte]" in params:
            try:
                since = int(params["created[gte]"])
            except ValueError:
                return _error(400, "invalid_request_error", "parameter_invalid", "created[gte] must be a Unix timestamp.", "created[gte]")
            rows = [order for order in rows if order["created"] >= since]

        after = params.get("starting_after")
        if after is not None:
            position = next((index for index, order in enumerate(rows) if order["id"] == after), None)
            if position is None:
                return _error(400, "invalid_request_error", "resource_missing", "No such order in this list: %s." % after, "starting_after")
            rows = rows[position + 1:]

        page = [dict(order) for order in rows[:limit]]
        return 200, {"object": "list", "url": "/v1/orders", "has_more": len(rows) > limit, "data": page}, {}

    def _retrieve(self, order_id):
        for order in self._orders:
            if order["id"] == order_id:
                return 200, dict(order), {}
        return _error(404, "invalid_request_error", "resource_missing", "No such order: %s." % order_id, "id")
