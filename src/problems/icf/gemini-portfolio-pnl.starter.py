from decimal import Decimal  # never float for money or quantities

SUPPORTED = {'BTC', 'ETH', 'LTC', 'XLM'}


class Portfolio:
    """Quantities and prices arrive as decimal strings such as '0.00012345'."""

    def __init__(self) -> None:
        raise NotImplementedError

    # ---- level 1 ----------------------------------------------------------
    def buy(self, user: str, asset: str, qty: str, price: str) -> str:
        raise NotImplementedError

    def sell(self, user: str, asset: str, qty: str, price: str) -> str:
        raise NotImplementedError

    def avg_buy_price(self, user: str, asset: str) -> str:
        raise NotImplementedError

    # ---- level 2 ----------------------------------------------------------
    def position(self, user: str, asset: str) -> str:
        raise NotImplementedError

    def realized_pnl(self, user: str) -> str:
        raise NotImplementedError

    # ---- level 3 ----------------------------------------------------------
    def avg_cost(self, user: str, asset: str) -> str:
        raise NotImplementedError

    def set_fee(self, bps: int) -> str:
        raise NotImplementedError
