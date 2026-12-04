"""Every error the portal raises on purpose.

Each one carries the HTTP status the web layer answers with, and a code,
which is the class name. Anything else that escapes a call is a bug, and the
web layer turns it into a 500.
"""


class DeskError(Exception):
    """Base class for every error in this package."""

    status = 500

    @property
    def code(self) -> str:
        return type(self).__name__


class BadRequest(DeskError):
    """The caller sent something the call does not accept."""

    status = 400


class Forbidden(DeskError):
    """The user is signed in but may not do this."""

    status = 403


class CaseNotFound(DeskError):
    """No such case, or none this user may see. The two look the same on purpose."""

    status = 404
