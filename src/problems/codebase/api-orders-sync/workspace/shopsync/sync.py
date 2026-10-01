from dataclasses import dataclass


@dataclass
class SyncResult:
    inserted: int = 0
    updated: int = 0
    unchanged: int = 0
    # Pass this as `since` next time to pick up where this run stopped.
    next_since: int = 0


def sync_orders(client, store, since):
    """Copy every order created at or after `since` into `store`.

    Returns a SyncResult. TODO: see task 3 in README.md.
    """
    raise NotImplementedError
