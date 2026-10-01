"""Replay the start of a day at the warehouses and print the stock table.

    python main.py
"""

from inventory.clock import ManualClock
from inventory.errors import InventoryError
from inventory.loader import load_stock, load_warehouses
from inventory.report import stock_table
from inventory.reservations import ReservationService

SKUS = ["CAP-01", "MUG-01", "TEE-M"]


def describe(reservation) -> str:
    held = ", ".join(f"{a.qty} {a.sku} from {a.warehouse}" for a in reservation.allocations)
    return f"{reservation.id} for {reservation.order_id} ({reservation.status}): {held}"


def main() -> None:
    warehouses = load_warehouses("data/warehouses.json")
    ledger = load_stock("data/stock.csv", warehouses)
    service = ReservationService(ledger, warehouses, ManualClock())

    print(stock_table(ledger, warehouses, SKUS))
    print()
    print(describe(service.reserve("O-1041", [("MUG-01", 8), ("CAP-01", 2)])))
    try:
        service.reserve("O-1042", [("MUG-01", 3), ("TEE-M", 50)])
    except InventoryError as error:
        print(f"O-1042 refused: {type(error).__name__}: {error}")
    print()
    print(stock_table(ledger, warehouses, SKUS))


if __name__ == "__main__":
    main()
