from shopsync.auth import TokenSource
from shopsync.errors import ApiError, AuthError
from shopsync.retry import RetryPolicy

# The largest page the API allows. Bigger pages mean fewer requests.
PAGE_SIZE = 100


def _retryable(status):
    return status == 429 or status >= 500


def _error_code(response):
    error = response.json.get("error") if isinstance(response.json, dict) else None
    return error.get("code") if isinstance(error, dict) else None


class OrdersClient:
    """A small client for the Orders API. API.md documents the API itself.

    Every endpoint method goes through `request`, so retries, rate limits and
    token refresh are handled in one place and every endpoint gets them.
    """

    def __init__(self, transport, client_id, client_secret, policy=None):
        self._transport = transport
        self._tokens = TokenSource(transport, client_id, client_secret)
        self._policy = policy or RetryPolicy()

    def request(self, method, path, params=None):
        """Send one API request and return the JSON body of the 2xx answer.

        Raises AuthError when the credentials or token are refused, and
        ApiError for any other 4xx or once the retries run out.
        """
        failures = 0
        fresh_token = False
        while True:
            # Headers are built on every pass, so a resend after a refresh
            # carries the new token rather than the one that just expired.
            response = self._transport.request(method, path, headers=self._headers(), params=params)
            status = response.status
            if 200 <= status < 300:
                return response.json

            if status == 401:
                # An expired token is routine: get a new one and send again.
                # A token fetched a moment ago being refused is not, and
                # refreshing again would loop for as long as the API says no.
                if _error_code(response) == "token_expired" and not fresh_token:
                    self._tokens.refresh()
                    fresh_token = True
                    continue
                raise AuthError.from_response(response)
            fresh_token = False

            if not _retryable(status):
                raise ApiError.from_response(response)

            failures += 1
            if failures >= self._policy.max_attempts:
                raise ApiError.from_response(response)
            self._transport.sleep(self._wait(response, failures))

    def _wait(self, response, failures):
        """Seconds to wait before sending again.

        A 429 says exactly how long in Retry-After, and waiting less only buys
        another 429. Everything else backs off on the policy's schedule.
        """
        if response.status == 429:
            retry_after = response.headers.get("Retry-After")
            if retry_after is not None:
                return int(retry_after)
        return self._policy.backoff(failures)

    def _headers(self):
        return {"Authorization": "Bearer " + self._tokens.token()}

    def get_order(self, order_id):
        """One order by id. Raises ApiError (404, resource_missing) if there is none."""
        return self.request("GET", "/v1/orders/" + order_id)

    def list_orders(self, since):
        """Every order created at or after `since` (a Unix timestamp), oldest first.

        One request per page. Each page is asked for once: the cursor only
        moves after a page has come back, so a retry resends the same page
        and never skips or repeats one.
        """
        params = {"limit": PAGE_SIZE, "created[gte]": since}
        orders = []
        while True:
            page = self.request("GET", "/v1/orders", params=params)
            orders.extend(page["data"])
            if not page["has_more"] or not page["data"]:
                return orders
            params = dict(params, starting_after=page["data"][-1]["id"])
