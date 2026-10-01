import uuid

from refunds.errors import ApiError
from refunds.retry import RetryPolicy
from vendor import TransportTimeout


def _retryable(status):
    return status == 429 or status >= 500


class PaymentsClient:
    """A small client for the Payments API. API.md documents the API itself."""

    def __init__(self, transport, api_key, policy=None):
        self._transport = transport
        self._api_key = api_key
        self._policy = policy or RetryPolicy()

    def get_charge(self, charge_id):
        """The charge object. Raises ApiError (404, resource_missing) if there is none."""
        return self._send("GET", "/v1/charges/" + charge_id, self._headers())

    def create_refund(self, charge, amount, idempotency_key=None, reason="requested_by_customer"):
        """Refund `amount` cents of `charge`. Returns the refund object.

        Every send of this one call carries the same Idempotency-Key, so the
        API makes the refund at most once however many sends it takes. The
        key is chosen before the first send: a fresh key per send would turn
        every lost answer into a second refund.
        """
        headers = self._headers()
        headers["Idempotency-Key"] = idempotency_key or str(uuid.uuid4())
        body = {"charge": charge, "amount": amount, "reason": reason}
        return self._send("POST", "/v1/refunds", headers, body)

    def _send(self, method, path, headers, body=None):
        """Send until there is a definite answer, and return the 2xx body.

        A timeout, a 429 and a 5xx all mean "no answer yet", so they share
        one count of failed sends and one way of waiting. Any other 4xx is a
        definite answer and is raised at once.
        """
        failures = 0
        while True:
            try:
                response = self._transport.request(method, path, headers=headers, json=body)
            except TransportTimeout:
                response = None

            if response is not None:
                if 200 <= response.status < 300:
                    return response.json
                if not _retryable(response.status):
                    raise ApiError.from_response(response)

            failures += 1
            if failures >= self._policy.max_attempts:
                raise ApiError.timeout() if response is None else ApiError.from_response(response)
            self._transport.sleep(self._wait(response, failures))

    def _wait(self, response, failures):
        if response is not None and response.status == 429:
            retry_after = response.headers.get("Retry-After")
            if retry_after is not None:
                return int(retry_after)
        return self._policy.backoff(failures)

    def _headers(self):
        return {"Authorization": "Bearer " + self._api_key}
