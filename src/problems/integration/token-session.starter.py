class TokenStore:
    """Holds one access token and the time it stops being valid."""

    def __init__(self):
        raise NotImplementedError

    def current(self, now) -> str | None:
        """The saved token if it is still valid at `now`, otherwise None."""
        raise NotImplementedError

    def save(self, token, expires_in, now) -> None:
        raise NotImplementedError

    def clear(self) -> None:
        raise NotImplementedError


class Session:
    """Sends GET requests with a valid access token."""

    def __init__(self, client):
        raise NotImplementedError

    def get(self, path) -> dict | None:
        raise NotImplementedError
