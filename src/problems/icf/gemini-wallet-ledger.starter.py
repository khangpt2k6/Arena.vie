from decimal import Decimal  # exact decimal arithmetic, never float


class Ledger:
    """Amounts arrive and leave as strings.

    Print an amount as a plain decimal with trailing zeros removed and no
    exponent: "30.10" -> "30.1", "100" -> "100", zero -> "0".
    """

    def __init__(self) -> None:
        raise NotImplementedError

    # ---- level 1 ----------------------------------------------------------
    def mint(self, txid: str, to: str, amount: str) -> str:
        raise NotImplementedError

    def transfer(self, txid: str, frm: str, to: str, amount: str) -> str:
        raise NotImplementedError

    def balance(self, addr: str) -> str:
        raise NotImplementedError

    def history(self, addr: str) -> list[str]:
        raise NotImplementedError

    # ---- level 3 ----------------------------------------------------------
    def hold(self, txid: str, addr: str, amount: str) -> str:
        raise NotImplementedError

    def settle(self, txid: str) -> str:
        raise NotImplementedError

    def release(self, txid: str) -> str:
        raise NotImplementedError

    def available(self, addr: str) -> str:
        raise NotImplementedError
