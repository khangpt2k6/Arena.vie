from shopsync.errors import AuthError


class TokenSource:
    """Gets access tokens from POST /oauth/token and remembers the current one.

    It does not track when a token expires. The API says so with a 401, and
    the client decides what to do about it.
    """

    def __init__(self, transport, client_id, client_secret):
        self._transport = transport
        self._client_id = client_id
        self._client_secret = client_secret
        self._token = None

    def token(self):
        """The current access token, fetching one first if there is none."""
        if self._token is None:
            self._token = self._fetch()
        return self._token

    def refresh(self):
        """Throw the current token away and fetch a new one. Returns it."""
        self._token = None
        return self.token()

    def _fetch(self):
        response = self._transport.request(
            "POST",
            "/oauth/token",
            json={
                "grant_type": "client_credentials",
                "client_id": self._client_id,
                "client_secret": self._client_secret,
            },
        )
        if response.status != 200:
            raise AuthError.from_response(response)
        return response.json["access_token"]
