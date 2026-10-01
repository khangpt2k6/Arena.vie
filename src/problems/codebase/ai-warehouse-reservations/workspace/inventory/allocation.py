from inventory.errors import InsufficientStock, InvalidQuantity, UnknownSku
from inventory.ledger import StockLedger
from inventory.models import Allocation, Warehouse


def by_preference(warehouses: list[Warehouse]) -> list[Warehouse]:
    """Lowest rank first. Equal ranks go A to Z by code."""
    return sorted(warehouses, key=lambda warehouse: (warehouse.rank, warehouse.code))


def check_line(ledger: StockLedger, sku: str, qty: int) -> None:
    """Reject a line no amount of stock could satisfy."""
    if qty <= 0:
        raise InvalidQuantity(f"{sku}: quantity must be positive, got {qty}")
    if not ledger.knows(sku):
        raise UnknownSku(sku)


def plan_allocation(
    ledger: StockLedger,
    warehouses: list[Warehouse],
    sku: str,
    qty: int,
) -> list[Allocation]:
    """Decide which warehouses `qty` units of `sku` come from. Changes nothing.

    One shipment beats several: if a single warehouse can cover the whole
    quantity, the most preferred of those takes all of it. Otherwise the
    quantity is split, taking everything each warehouse has, in preference
    order, until it is covered.
    """
    check_line(ledger, sku, qty)
    available = ledger.total_available(sku)
    if available < qty:
        raise InsufficientStock(sku, qty, available)

    ordered = by_preference(warehouses)
    for warehouse in ordered:
        if ledger.available(warehouse.code, sku) >= qty:
            return [Allocation(warehouse.code, sku, qty)]

    plan = []
    remaining = qty
    for warehouse in ordered:
        take = min(ledger.available(warehouse.code, sku), remaining)
        if take > 0:
            plan.append(Allocation(warehouse.code, sku, take))
            remaining -= take
        if remaining == 0:
            break
    return plan
