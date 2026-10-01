"""Every error the inventory service raises on purpose.

Callers that only care whether an operation worked catch InventoryError.
"""


class InventoryError(Exception):
    """Base class for every error in this package."""


class UnknownWarehouse(InventoryError):
    """No warehouse has this code."""


class UnknownSku(InventoryError):
    """No warehouse has ever stocked this SKU."""


class InvalidQuantity(InventoryError):
    """A quantity that is zero, negative, or more than there is to take."""


class InsufficientStock(InventoryError):
    """Not enough available stock to cover a request."""

    def __init__(self, sku: str, wanted: int, available: int):
        super().__init__(f"{sku}: wanted {wanted}, available {available}")
        self.sku = sku
        self.wanted = wanted
        self.available = available


class ReservationNotFound(InventoryError):
    """No reservation has this id."""


class ReservationClosed(InventoryError):
    """The reservation was already released, committed or expired."""


class ReservationExpired(InventoryError):
    """The reservation's hold ran out before it was committed."""


class BackorderPending(InventoryError):
    """The reservation still owes stock, so it cannot ship yet."""
