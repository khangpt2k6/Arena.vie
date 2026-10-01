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

    Returns a SyncResult. The store already knows whether an order is new,
    changed or the same, so this only counts what it says.
    """
    result = SyncResult(next_since=since)
    for order in client.list_orders(since):
        outcome = store.upsert(order)
        if outcome == "inserted":
            result.inserted += 1
        elif outcome == "updated":
            result.updated += 1
        else:
            result.unchanged += 1
        result.next_since = max(result.next_since, order["created"])
    return result
