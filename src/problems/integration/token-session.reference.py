class TokenStore:
    """Holds one access token and the time it stops being valid.

    Kept out of Session so the expiry rule lives in one place. Session asks a
    yes or no question, "is there a usable token right now", and never does
    the arithmetic itself.
    """

    def __init__(self):
        self._token = None
        self._expires_at = 0

    def current(self, now) -> str | None:
        if self._token is not None and now < self._expires_at:
            return self._token
        return None

    def save(self, token, expires_in, now) -> None:
        self._token = token
        self._expires_at = now + expires_in

    def clear(self) -> None:
        self._token = None


class Session:
    """Sends GET requests with a valid access token."""

    MAX_GETS = 2

    def __init__(self, client):
        self._client = client
        self._tokens = TokenStore()

    def get(self, path) -> dict | None:
        # A 401 earns exactly one more try with a fresh token. The loop bound
        # is what stops a server that rejects every token from looping forever.
        for _ in range(self.MAX_GETS):
            token = self._token()
            if token is None:
                return None
            status, body = self._client.get(path, token)
            if status != 401:
                return body if status == 200 else None
            self._tokens.clear()
        return None

    def _token(self):
        """The saved token, or a new one from POST /token, or None."""
        now = self._client.now()
        token = self._tokens.current(now)
        if token is not None:
            return token
        status, body = self._client.post('/token')
        if status != 200:
            return None
        self._tokens.save(body['token'], body['expires_in'], now)
        return body['token']
