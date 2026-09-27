class TokenBucket:
    """The client side copy of the server's rate limit."""

    def __init__(self, capacity, refill_seconds):
        raise NotImplementedError

    def wait_time(self, now) -> int:
        """Seconds until a token is available. 0 if one is available now."""
        raise NotImplementedError

    def take(self, now) -> None:
        raise NotImplementedError


class Uploader:
    """Uploads items in order without ever being rate limited."""

    def __init__(self, client, bucket):
        raise NotImplementedError

    def upload(self, item_ids, deadline) -> list[str]:
        raise NotImplementedError
