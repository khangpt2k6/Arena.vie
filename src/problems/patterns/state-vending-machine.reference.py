class Slot:
    """One product slot. It owns its own count and price."""

    def __init__(self, item, count, price):
        self.item = item
        self._count = int(count)
        self._price = int(price)

    @property
    def count(self):
        return self._count

    @property
    def price(self):
        return self._price

    def refill(self, count, price):
        self._count += int(count)
        self._price = int(price)

    def take(self):
        self._count -= 1


class State:
    """The base state. Refusing is the default behaviour."""

    name = "?"

    def insert_coin(self, machine, amount):
        raise NotImplementedError

    def select(self, machine, item):
        return "insert coin first"

    def dispense(self, machine):
        return "nothing selected"

    def refund(self, machine):
        amount = machine._take_balance()
        machine._clear_selection()
        machine._go_to(IdleState())
        return "refunded %d" % amount


class IdleState(State):
    name = "idle"

    def insert_coin(self, machine, amount):
        if amount <= 0:
            return "rejected"
        machine._add_balance(amount)
        machine._go_to(HasMoneyState())
        return "balance %d" % machine.balance


class HasMoneyState(State):
    name = "has_money"

    def insert_coin(self, machine, amount):
        if amount <= 0:
            return "rejected"
        machine._add_balance(amount)
        return "balance %d" % machine.balance

    def select(self, machine, item):
        slot = machine._slot(item)
        if slot is None:
            return "unknown item"
        if slot.count == 0:
            return "sold out"
        if machine.balance < slot.price:
            return "need %d more" % (slot.price - machine.balance)
        machine._set_selection(item)
        machine._go_to(ReadyState())
        return "ready %s" % item


class ReadyState(HasMoneyState):
    """An item is selected. The only difference is that dispensing now works."""

    name = "ready"

    def dispense(self, machine):
        slot = machine._slot(machine.selection)
        slot.take()
        change = machine.balance - slot.price
        machine._take_balance()
        machine._clear_selection()
        machine._go_to(IdleState())
        return "dispensed %s change %d" % (slot.item, change)


class VendingMachine:
    """Delegates every operation to the current state."""

    def __init__(self):
        self._slots = {}
        self._state = IdleState()
        self.balance = 0
        self.selection = None

    def restock(self, item, count, price):
        slot = self._slots.get(item)
        if slot is None:
            self._slots[item] = Slot(item, count, price)
        else:
            slot.refill(count, price)
        return "stocked %s %d @ %d" % (item, self._slots[item].count, self._slots[item].price)

    def _slot(self, item):
        return self._slots.get(item)

    def stock(self, item):
        slot = self._slots.get(item)
        return slot.count if slot else 0

    def _add_balance(self, amount):
        self.balance += int(amount)

    def _take_balance(self):
        amount = self.balance
        self.balance = 0
        return amount

    def _set_selection(self, item):
        self.selection = item

    def _clear_selection(self):
        self.selection = None

    def _go_to(self, state):
        self._state = state

    def state_name(self):
        return self._state.name

    def insert_coin(self, amount):
        return self._state.insert_coin(self, int(amount))

    def select(self, item):
        return self._state.select(self, item)

    def dispense(self):
        return self._state.dispense(self)

    def refund(self):
        return self._state.refund(self)
