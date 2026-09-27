from abc import ABC, abstractmethod

from shop.cart import Cart


class Rule(ABC):
    """One discount.

    `name` is what the receipt shows. `priority` decides the order rules are
    applied in: lower numbers first.
    """

    name = "rule"

    def __init__(self, priority: int = 100):
        self.priority = priority

    @abstractmethod
    def discount(self, cart: Cart, running_cents: int) -> int:
        """Cents to take off.

        `running_cents` is the total after every rule applied before this one.
        """
