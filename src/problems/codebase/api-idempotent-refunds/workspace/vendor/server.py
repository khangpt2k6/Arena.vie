"""The Payments API, running in this process. API.md is its documentation.

A refund request goes through these steps, in order: the API key, the rate
limit, the seeded failures from chaos.py that happen before any work, the
Idempotency-Key, validation, and finally the refund itself. The seeded
failures that happen after the refund is made ("commit then 502" and "commit
then timeout") replace the answer only once the refund exists.
"""

import json
import math

from .chaos import Chaos

REASONS = ("duplicate", "fraudulent", "requested_by_customer")
REFUND_FIELDS = ("charge", "amount", "reason")
MAX_KEY_LENGTH = 255

# What handle() returns for a response that never arrives.
TIMEOUT = (None, {}, None)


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


class PaymentsServer:
    def __init__(self, clock, seed, chaos, charges, api_key):
        self._clock = clock
        self._api_key = api_key
        self._chaos = Chaos(seed, chaos)
        self._charges = {
            charge_id: {
                "id": charge_id,
                "object": "charge",
                "amount": amount,
                "amount_refunded": 0,
                "currency": "usd",
                "refunded": False,
            }
            for charge_id, amount in charges.items()
        }
        self._refunds = []
        self._keys_of = {}
        self._idempotency = {}
        self._blocked_until = None
        self._served = 0
        self.early_retries = 0
        self.lost_after_commit = 0

    # ------------------------------------------------------------ for tests

    @property
    def charges(self):
        return {charge_id: dict(charge) for charge_id, charge in self._charges.items()}

    @property
    def refunds(self):
        """Every refund made, oldest first.

        Each one also carries "idempotency_key": the key of the request that
        made it, or None. The API never returns that field; the sandbox
        records it so tests can see which request made which refund.
        """
        return [dict(refund, idempotency_key=self._keys_of[refund["id"]]) for refund in self._refunds]

    def fail_next(self, kind, times=1, charge=None, retry_after=1):
        """Fail the next `times` refund requests (only for `charge`, if given).

        `kind` is 429, 500, 502 or 503 (nothing happens), "timeout" (the
        request is lost, nothing happens), "commit_then_502" or
        "commit_then_timeout" (the refund is made, then the answer is lost).
        """
        self._chaos.force(kind, times=times, charge=charge, retry_after=retry_after)

    # ------------------------------------------------------------ the wire

    def handle(self, method, path, headers, params, body):
        self._served += 1
        status, answer, extra = self._route(method, path, headers, body)
        if status is None:
            return TIMEOUT
        response_headers = {"Request-Id": "req_%06d" % self._served}
        response_headers["Content-Type"] = "application/json" if answer is not None else "text/html"
        response_headers.update(extra)
        return status, response_headers, answer

    def _route(self, method, path, headers, body):
        if path == "/v1/refunds":
            if method != "POST":
                return _error(405, "invalid_request_error", "method_not_allowed", "Use POST /v1/refunds.")
        elif path.startswith("/v1/charges/"):
            if method != "GET":
                return _error(405, "invalid_request_error", "method_not_allowed", "Use GET %s." % path)
        else:
            return _error(404, "invalid_request_error", "route_not_found", "Unrecognized request URL (%s %s)." % (method, path))

        denied = self._authenticate(headers)
        if denied:
            return denied
        if path.startswith("/v1/charges/"):
            return self._retrieve_charge(path[len("/v1/charges/"):])

        limited = self._rate_limited()
        if limited:
            return limited
        fault = self._chaos.draw(body)
        kind = fault[0] if fault else None
        if kind == 429:
            self._blocked_until = self._clock.now() + fault[1]
            return self._too_many(fault[1])
        if kind == "timeout":
            return TIMEOUT
        if isinstance(kind, int):
            return self._server_error(kind)

        status, answer, extra = self._create_refund(headers, body)
        if status == 200 and kind in ("commit_then_502", "commit_then_timeout"):
            self.lost_after_commit += 1
            return TIMEOUT if kind == "commit_then_timeout" else (502, None, {})
        return status, answer, extra

    def _authenticate(self, headers):
        value = _header(headers, "Authorization")
        if not value:
            return _error(401, "authentication_error", "missing_api_key", "No API key. Send Authorization: Bearer <key>.")
        scheme, _, key = value.partition(" ")
        if scheme != "Bearer" or key != self._api_key:
            return _error(401, "authentication_error", "invalid_api_key", "Invalid API key provided.")
        return None

    def _rate_limited(self):
        now = self._clock.now()
        if self._blocked_until is None or now >= self._blocked_until:
            return None
        # Coming back before Retry-After has passed. A real API counts this
        # against you too, so it answers 429 again.
        self.early_retries += 1
        return self._too_many(max(1, math.ceil(self._blocked_until - now)))

    def _too_many(self, seconds):
        status, answer, _ = _error(429, "rate_limit_error", "rate_limited", "Too many requests. Retry after %d seconds." % seconds)
        return status, answer, {"Retry-After": str(seconds)}

    def _server_error(self, status):
        if status == 502:
            return 502, None, {}
        if status == 503:
            return _error(503, "api_error", "service_unavailable", "The service is temporarily unavailable.")
        return _error(status, "api_error", "internal_error", "Something went wrong on our end.")

    def _retrieve_charge(self, charge_id):
        charge = self._charges.get(charge_id)
        if charge is None:
            return _error(404, "invalid_request_error", "resource_missing", "No such charge: %s." % charge_id, "id")
        return 200, dict(charge), {}

    def _create_refund(self, headers, body):
        key = _header(headers, "Idempotency-Key")
        if key is not None:
            if not 1 <= len(key) <= MAX_KEY_LENGTH:
                return _error(400, "invalid_request_error", "parameter_invalid", "Idempotency-Key must be 1 to %d characters." % MAX_KEY_LENGTH, "Idempotency-Key")
            fingerprint = json.dumps(body, sort_keys=True)
            saved = self._idempotency.get(key)
            if saved is not None:
                if saved["fingerprint"] != fingerprint:
                    return _error(
                        409,
                        "idempotency_error",
                        "idempotency_conflict",
                        "Keys for idempotent requests can only be used with the same parameters they were first used with.",
                    )
                return 200, dict(saved["refund"]), {"Idempotent-Replayed": "true"}

        status, answer, extra = self._validate_and_refund(body)
        # Only a refund that was made is saved under the key. A request that
        # failed validation did nothing, so the same key may be used again.
        if status == 200 and key is not None:
            self._idempotency[key] = {"fingerprint": json.dumps(body, sort_keys=True), "refund": dict(answer)}
        if status == 200:
            self._keys_of[answer["id"]] = key
        return status, answer, extra

    def _validate_and_refund(self, body):
        if not isinstance(body, dict):
            return _error(400, "invalid_request_error", "parameter_missing", "Send a JSON body with charge and amount.")
        unknown = sorted(name for name in body if name not in REFUND_FIELDS)
        if unknown:
            return _error(400, "invalid_request_error", "parameter_unknown", "Received unknown parameter: %s." % unknown[0], unknown[0])
        for name in ("charge", "amount"):
            if name not in body:
                return _error(400, "invalid_request_error", "parameter_missing", "Missing required parameter: %s." % name, name)
        amount = body["amount"]
        if isinstance(amount, bool) or not isinstance(amount, int) or amount <= 0:
            return _error(400, "invalid_request_error", "parameter_invalid", "amount must be a positive integer of cents.", "amount")
        reason = body.get("reason", "requested_by_customer")
        if reason not in REASONS:
            return _error(400, "invalid_request_error", "parameter_invalid", "reason must be one of %s." % ", ".join(REASONS), "reason")

        charge = self._charges.get(body["charge"])
        if charge is None:
            return _error(404, "invalid_request_error", "resource_missing", "No such charge: %s." % body["charge"], "charge")
        left = charge["amount"] - charge["amount_refunded"]
        if amount > left:
            return _error(
                400,
                "invalid_request_error",
                "amount_too_large",
                "Refund amount (%d) is greater than the unrefunded amount on the charge (%d)." % (amount, left),
                "amount",
            )

        charge["amount_refunded"] += amount
        charge["refunded"] = charge["amount_refunded"] == charge["amount"]
        refund = {
            "id": "re_%04d" % (len(self._refunds) + 1),
            "object": "refund",
            "charge": charge["id"],
            "amount": amount,
            "currency": charge["currency"],
            "reason": reason,
            "status": "succeeded",
            "created": self._clock.now(),
        }
        self._refunds.append(refund)
        return 200, dict(refund), {}
