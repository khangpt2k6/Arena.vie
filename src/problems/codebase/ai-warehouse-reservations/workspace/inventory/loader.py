import csv
import json

from inventory.errors import UnknownWarehouse
from inventory.ledger import StockLedger
from inventory.models import Warehouse


def load_warehouses(path: str = "data/warehouses.json") -> list[Warehouse]:
    with open(path, encoding="utf-8") as handle:
        return [Warehouse(entry["code"], entry["name"], int(entry["rank"])) for entry in json.load(handle)]


def load_stock(path: str, warehouses: list[Warehouse]) -> StockLedger:
    """Read a warehouse,sku,bin,qty CSV into a ledger.

    A SKU can sit in several bins of one warehouse. The ledger does not track
    bins, so their quantities add up.
    """
    codes = {warehouse.code for warehouse in warehouses}
    ledger = StockLedger()
    with open(path, encoding="utf-8", newline="") as handle:
        for row in csv.DictReader(handle):
            warehouse = row["warehouse"].strip()
            if warehouse not in codes:
                raise UnknownWarehouse(warehouse)
            ledger.add_stock(warehouse, row["sku"].strip(), int(row["qty"]))
    return ledger
