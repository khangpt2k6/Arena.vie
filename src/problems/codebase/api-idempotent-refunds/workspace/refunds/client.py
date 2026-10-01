import uuid

from refunds.errors import ApiError
from refunds.retry import RetryPolicy


class PaymentsClient:
    """A small client for the Payments API. API.md documents the API itself."""

    def __init__(self, transport, api_key, policy=None):
        self._transport = transport
        self._api_key = api_key
        self._policy = policy or RetryPolicy()

    def get_charge(self, charge_id):
        """The charge object. Raises ApiError (404, resource_missing) if there is none."""
        response = self._transport.request("GET", "/v1/charges/" + charge_id, headers=self._headers())
        if response.status != 200:
            raise ApiError.from_response(response)
        return response.json

    def create_refund(self, charge, amount, idempotency_key=None, reason="requested_by_customer"):
        """Refund `amount` cents of `charge`. Returns the refund object.

        Sends again on a 5xx, backing off between sends.
        TODO: see task 1 in README.md.
        """
        body = {"charge": charge, "amount": amount, "reason": reason}
        failures = 0
        while True:
            headers = self._headers()
            headers["Idempotency-Key"] = idempotency_key or str(uuid.uuid4())
            response = self._transport.request("POST", "/v1/refunds", headers=headers, json=body)
            if response.status == 200:
                return response.json
            if response.status >= 500:
                failures += 1
                if failures >= self._policy.max_attempts:
                    raise ApiError.from_response(response)
                self._transport.sleep(self._policy.backoff(failures))
                continue
            raise ApiError.from_response(response)

    def _headers(self):
        return {"Authorization": "Bearer " + self._api_key}
