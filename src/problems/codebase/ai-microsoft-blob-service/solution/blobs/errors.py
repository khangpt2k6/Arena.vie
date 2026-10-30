"""Every error the service raises on purpose.

Each one carries the HTTP status a REST front end would answer with, and a
code, which is the class name. Callers that only care whether a call worked
catch StorageError.
"""


class StorageError(Exception):
    """Base class for every error in this package."""

    status = 500

    @property
    def code(self) -> str:
        return type(self).__name__


class InvalidName(StorageError):
    """A container or blob name breaks the rules in blobs/names.py."""

    status = 400


class ContainerNotFound(StorageError):
    status = 404


class BlobNotFound(StorageError):
    status = 404


class ContainerAlreadyExists(StorageError):
    status = 409


class BlobAlreadyExists(StorageError):
    """The write sent if_none_match="*" and the blob is already there."""

    status = 409


class ConditionNotMet(StorageError):
    """if_match or if_none_match named a version the blob is not at."""

    status = 412


# ---------------------------------------------------------- leases


class InvalidLeasePeriod(StorageError):
    """A lease duration or break period is out of range."""

    status = 400


class LeaseAlreadyPresent(StorageError):
    """Acquire on a blob that is leased."""

    status = 409


class LeaseNotPresent(StorageError):
    """Renew or release found no lease, or break found the blob not leased."""

    status = 409


class LeaseIdMismatch(StorageError):
    """Renew or release with an id that is not the blob's lease."""

    status = 409


class LeaseBroken(StorageError):
    """Renew of a lease that is breaking or broken."""

    status = 409


class LeaseRequired(StorageError):
    """A write without a lease id on a leased blob."""

    status = 412


class LeaseNotHeld(StorageError):
    """A write sent a lease id that does not hold the blob."""

    status = 412
