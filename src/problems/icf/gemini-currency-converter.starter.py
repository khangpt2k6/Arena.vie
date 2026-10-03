from decimal import Decimal  # exact decimal arithmetic, never float

# Decimal places each valid currency is shown with.
PRECISION = {"USD": 2, "EUR": 2, "GBP": 2, "JPY": 0, "BTC": 8, "ETH": 8, "SOL": 6, "USDC": 6}


class CurrencyConverter:
    def __init__(self) -> None:
        raise NotImplementedError

    # ---- level 1 ----------------------------------------------------------
    def rate(self, frm: str, to: str, rate: str) -> str:
        raise NotImplementedError

    def to_usd(self, amount: str, frm: str) -> str:
        raise NotImplementedError

    # ---- level 2 ----------------------------------------------------------
    def convert(self, amount: str, frm: str, to: str) -> str:
        raise NotImplementedError

    # ---- level 3 ----------------------------------------------------------
    def best(self, amount: str, frm: str, to: str) -> str:
        raise NotImplementedError
