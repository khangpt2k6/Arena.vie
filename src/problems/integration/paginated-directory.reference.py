class RetryPolicy:
    """Decides whether a failed call is worth another try, and how long to wait
    first. Owns no state about any particular request.

    Kept apart from Directory so the walk reads as a walk. What counts as
    retryable is a rule, and a rule that lives in its own class can be swapped
    without touching the code that paginates.
    """

    def __init__(self, max_attempts=3):
        self.max_attempts = max_attempts

    def should_retry(self, status, attempt):
        if attempt >= self.max_attempts:
            return False
        return status == 429 or 500 <= status < 600

    def wait_for(self, status, body, attempt):
        if status == 429 and isinstance(body, dict):
            return int(body.get('retry_after', 0))
        return 0


class Directory:
    """Walks a paginated user API and remembers what it has already read.

    Three things about the API drive this design. It paginates, so the walk is a
    loop over cursors rather than one call. It repeats records across pages, so
    identity lives in a dict rather than a list. And it fails in two different
    ways, one worth retrying and one not, which is what RetryPolicy answers.
    """

    def __init__(self, client, policy=None):
        self._client = client
        self._policy = policy or RetryPolicy()
        self._records = {}
        self._order = []
        self._complete = set()

    def _get(self, path):
        """One call plus however many retries the policy allows.

        Returns the body on success and None once the policy gives up, so
        every caller has exactly one failure shape to handle.
        """
        attempt = 0
        while True:
            attempt += 1
            status, body = self._client.get(path)
            if status == 200:
                return body
            if not self._policy.should_retry(status, attempt):
                return None
            wait = self._policy.wait_for(status, body, attempt)
            if wait:
                self._client.sleep(wait)

    def all_user_ids(self):
        cursor = '0'
        seen = set()
        while cursor is not None and cursor not in seen:
            seen.add(cursor)
            body = self._get('/users?cursor=%s' % cursor)
            # A body that is not an object is a page we cannot read. Stopping
            # beats guessing, and it beats raising: the ids already collected
            # are still the right answer for the pages that did parse.
            if not isinstance(body, dict):
                break
            for record in body.get('users') or []:
                self._remember(record)
            cursor = body.get('next')
        return list(self._order)

    def _remember(self, record):
        if not isinstance(record, dict):
            return
        user_id = record.get('id')
        if user_id is None or user_id in self._records:
            return
        self._records[user_id] = record
        self._order.append(user_id)

    def fetch_user(self, user_id):
        if user_id in self._complete:
            return self._records.get(user_id)
        body = self._get('/users/%s' % user_id)
        if isinstance(body, dict):
            self._records[user_id] = body
            if user_id not in self._order:
                self._order.append(user_id)
        self._complete.add(user_id)
        return self._records.get(user_id)
