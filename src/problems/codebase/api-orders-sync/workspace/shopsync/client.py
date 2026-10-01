from shopsync.auth import TokenSource
from shopsync.errors import ApiError
from shopsync.retry import RetryPolicy

# The largest page the API allows. Bigger pages mean fewer requests.
PAGE_SIZE = 100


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

        TODO: this sends once and raises on anything that is not a 2xx. Make
        it follow "Errors and retries" in README.md.
        """
        response = self._transport.request(method, path, headers=self._headers(), params=params)
        if 200 <= response.status < 300:
            return response.json
        raise ApiError.from_response(response)

    def _headers(self):
        return {"Authorization": "Bearer " + self._tokens.token()}

    def get_order(self, order_id):
        """One order by id. Raises ApiError (404, resource_missing) if there is none."""
        return self.request("GET", "/v1/orders/" + order_id)

    def list_orders(self, since):
        """Every order created at or after `since` (a Unix timestamp), oldest first.

        TODO: this returns the first page only. See "Pagination" in API.md.
        """
        page = self.request("GET", "/v1/orders", params={"limit": PAGE_SIZE, "created[gte]": since})
        return page["data"]
