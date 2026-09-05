class Slot:
    """One product slot. It owns its own count and price."""

    def __init__(self, item, count, price):
        self.item = item
        self.count = int(count)
        self.price = int(price)

    def refill(self, count, price):
        self.count += int(count)
        self.price = int(price)

    def take(self):
        self.count -= 1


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
        amount = machine.take_balance()
        machine.clear_selection()
        machine.go_to(IdleState())
        return "refunded %d" % amount


class IdleState(State):
    name = "idle"

    def insert_coin(self, machine, amount):
        if amount <= 0:
            return "rejected"
        machine.add_balance(amount)
        machine.go_to(HasMoneyState())
        return "balance %d" % machine.balance


class HasMoneyState(State):
    name = "has_money"

    def insert_coin(self, machine, amount):
        if amount <= 0:
            return "rejected"
        machine.add_balance(amount)
        return "balance %d" % machine.balance

    def select(self, machine, item):
        slot = machine.slot(item)
        if slot is None:
            return "unknown item"
        if slot.count == 0:
            return "sold out"
        if machine.balance < slot.price:
            return "need %d more" % (slot.price - machine.balance)
        machine.set_selection(item)
        machine.go_to(ReadyState())
        return "ready %s" % item


class ReadyState(HasMoneyState):
    """An item is selected. The only difference is that dispensing now works."""

    name = "ready"

    def dispense(self, machine):
        slot = machine.slot(machine.selection)
        slot.take()
        change = machine.balance - slot.price
        machine.take_balance()
        machine.clear_selection()
        machine.go_to(IdleState())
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

    def slot(self, item):
        return self._slots.get(item)

    def stock(self, item):
        slot = self._slots.get(item)
        return slot.count if slot else 0

    def add_balance(self, amount):
        self.balance += int(amount)

    def take_balance(self):
        amount = self.balance
        self.balance = 0
        return amount

    def set_selection(self, item):
        self.selection = item

    def clear_selection(self):
        self.selection = None

    def go_to(self, state):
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
