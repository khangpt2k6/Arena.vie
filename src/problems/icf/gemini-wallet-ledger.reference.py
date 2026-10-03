from decimal import Decimal

ZERO = Decimal(0)


def format_amount(amount: Decimal) -> str:
    """Plain decimal, trailing zeros stripped, no exponent, zero as "0".

    normalize() alone turns 100 into 1E+2, so it is formatted with "f" after.
    """
    if amount == 0:
        return "0"
    return format(amount.normalize(), "f")


class Account:
    """One address: its total balance, the part of it on hold, and its history."""

    def __init__(self) -> None:
        self.balance = ZERO
        self.history: list[str] = []
        self._held = ZERO

    def available(self) -> Decimal:
        return self.balance - self._held

    def reserve(self, amount: Decimal) -> None:
        self._held += amount

    def free(self, amount: Decimal) -> None:
        self._held -= amount

    def credit(self, txid: str, amount: Decimal) -> None:
        self.balance += amount
        self.history.append("%s +%s" % (txid, format_amount(amount)))

    def debit(self, txid: str, amount: Decimal) -> None:
        self.balance -= amount
        self.history.append("%s -%s" % (txid, format_amount(amount)))


class Hold:
    """Funds reserved on one account until they are settled or released."""

    def __init__(self, account: Account, amount: Decimal) -> None:
        self.account = account
        self.amount = amount


class Ledger:
    def __init__(self) -> None:
        self._accounts: dict[str, Account] = {}
        # txid -> (request key, the output the first request got)
        self._seen: dict[str, tuple] = {}
        # txid -> Hold, active holds only
        self._holds: dict[str, Hold] = {}

    def _account(self, addr: str) -> Account:
        account = self._accounts.get(addr)
        if account is None:
            account = self._accounts[addr] = Account()
        return account

    def _once(self, txid: str, key: tuple, apply) -> str:
        """Run a keyed request once. A replay gets the stored output back."""
        previous = self._seen.get(txid)
        if previous is not None:
            return previous[1] if previous[0] == key else "ERROR txid conflict"
        outcome = apply()
        self._seen[txid] = (key, outcome)
        return outcome

    # ---- level 1 ----------------------------------------------------------
    def mint(self, txid: str, to: str, amount: str) -> str:
        value = Decimal(amount)

        def apply() -> str:
            self._account(to).credit(txid, value)
            return "OK"

        return self._once(txid, ("MINT", to, value), apply)

    def transfer(self, txid: str, frm: str, to: str, amount: str) -> str:
        value = Decimal(amount)

        def apply() -> str:
            if frm == to:
                return "ERROR same address"
            source = self._account(frm)
            if source.available() < value:
                return "ERROR insufficient funds"
            source.debit(txid, value)
            self._account(to).credit(txid, value)
            return "OK"

        return self._once(txid, ("TRANSFER", frm, to, value), apply)

    def balance(self, addr: str) -> str:
        account = self._accounts.get(addr)
        return format_amount(account.balance if account else ZERO)

    def history(self, addr: str) -> list[str]:
        account = self._accounts.get(addr)
        return list(account.history) if account else []

    # ---- level 3 ----------------------------------------------------------
    def hold(self, txid: str, addr: str, amount: str) -> str:
        value = Decimal(amount)

        def apply() -> str:
            account = self._account(addr)
            if account.available() < value:
                return "ERROR insufficient funds"
            account.reserve(value)
            self._holds[txid] = Hold(account, value)
            return "OK"

        return self._once(txid, ("HOLD", addr, value), apply)

    def settle(self, txid: str) -> str:
        hold = self._holds.pop(txid, None)
        if hold is None:
            return "ERROR unknown hold"
        hold.account.free(hold.amount)
        hold.account.debit(txid, hold.amount)
        return "OK"

    def release(self, txid: str) -> str:
        hold = self._holds.pop(txid, None)
        if hold is None:
            return "ERROR unknown hold"
        hold.account.free(hold.amount)
        return "OK"

    def available(self, addr: str) -> str:
        account = self._accounts.get(addr)
        return format_amount(account.available() if account else ZERO)
