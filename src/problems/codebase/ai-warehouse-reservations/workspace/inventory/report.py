from inventory.allocation import by_preference
from inventory.ledger import StockLedger
from inventory.models import Warehouse


def stock_table(ledger: StockLedger, warehouses: list[Warehouse], skus: list[str]) -> str:
    """One row per SKU and warehouse, SKUs A to Z, warehouses in preference order."""
    lines = [f"{'SKU':<8}{'WH':<5}{'ON HAND':>8}{'HELD':>6}{'AVAILABLE':>11}"]
    for sku in sorted(skus):
        for warehouse in by_preference(warehouses):
            on_hand = ledger.on_hand(warehouse.code, sku)
            held = ledger.held(warehouse.code, sku)
            if on_hand or held:
                available = ledger.available(warehouse.code, sku)
                lines.append(f"{sku:<8}{warehouse.code:<5}{on_hand:>8}{held:>6}{available:>11}")
    return "\n".join(lines)
