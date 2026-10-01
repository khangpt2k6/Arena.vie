class ApiError(Exception):
    """The API refused a request, or kept failing until the client gave up.

    `status` is the HTTP status of the last response, or None when the last
    attempt timed out. `code` is the error code from the body (see the errors
    table in API.md), "timeout" for a timeout, or None when the body had no
    error object, which is what a 502 from the load balancer looks like.
    """

    def __init__(self, status, code=None, message=""):
        super().__init__("%s %s: %s" % (status, code or "-", message or "no message"))
        self.status = status
        self.code = code
        self.message = message

    @classmethod
    def from_response(cls, response):
        """The error for a Response."""
        error = response.json.get("error") if isinstance(response.json, dict) else None
        if not isinstance(error, dict):
            error = {}
        return cls(response.status, error.get("code"), error.get("message", ""))

    @classmethod
    def timeout(cls):
        """The error for a request whose answer never arrived."""
        return cls(None, "timeout", "no response before the timeout")
