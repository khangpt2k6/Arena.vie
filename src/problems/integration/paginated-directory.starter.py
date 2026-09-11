class RetryPolicy:
    """Decides whether a failed call is worth another try, and how long to wait
    first. Owns no state about any particular request.
    """

    def __init__(self, max_attempts=3):
        self.max_attempts = max_attempts

    def should_retry(self, status, attempt):
        raise NotImplementedError

    def wait_for(self, status, body, attempt):
        raise NotImplementedError


class Directory:
    """Walks a paginated user API and remembers what it has already read."""

    def __init__(self, client, policy=None):
        raise NotImplementedError

    def all_user_ids(self):
        """Every unique id the API will hand over, in first seen order."""
        raise NotImplementedError

    def fetch_user(self, user_id):
        """The full record for one id, as a dict.

        A second call for the same id must not reach the API again.
        """
        raise NotImplementedError
