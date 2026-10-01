class ApiError(Exception):
    """The API refused a request, or kept failing until the client gave up.

    `status` is the HTTP status of the last response. `code` is the error code
    from the body (see the errors table in API.md), or None when the body had
    no error object, which is what a 502 from the load balancer looks like.
    """

    def __init__(self, status, code=None, message=""):
        super().__init__("%s %s: %s" % (status, code or "-", message or "no message"))
        self.status = status
        self.code = code
        self.message = message

    @classmethod
    def from_response(cls, response):
        """Build the error from a Response. Works on AuthError too."""
        error = response.json.get("error") if isinstance(response.json, dict) else None
        if not isinstance(error, dict):
            error = {}
        return cls(response.status, error.get("code"), error.get("message", ""))


class AuthError(ApiError):
    """The credentials or the token were rejected.

    Sending the same request again with the same credentials will not help.
    """
