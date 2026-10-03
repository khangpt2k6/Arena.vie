from collections import deque
from decimal import ROUND_HALF_EVEN, ROUND_HALF_UP, Context, Decimal

# Decimal places each valid currency is shown with.
PRECISION = {"USD": 2, "EUR": 2, "GBP": 2, "JPY": 0, "BTC": 8, "ETH": 8, "SOL": 6, "USDC": 6}

# The default context keeps 28 significant digits and would round a long chain
# of 20 digit factors in the middle. 1000 digits keeps every product exact.
EXACT = Context(prec=1000)
INVERSE = Context(prec=20, rounding=ROUND_HALF_EVEN)
ONE = Decimal(1)


def format_amount(value: Decimal, currency: str) -> str:
    """Round once, half up, to the currency's places. No trailing zeros, no exponent."""
    step = Decimal((0, (1,), -PRECISION[currency]))
    text = format(value.quantize(step, rounding=ROUND_HALF_UP, context=EXACT), "f")
    if "." in text:
        text = text.rstrip("0").rstrip(".")
    return text


class RateGraph:
    """Every known rate, stored in both directions as a multiplier."""

    def __init__(self) -> None:
        # _edges[a][b] is how many b one a buys: the given rate, or its inverse.
        self._edges: dict[str, dict[str, Decimal]] = {}

    def set_rate(self, frm: str, to: str, rate: Decimal) -> None:
        self._edges.setdefault(frm, {})[to] = rate
        self._edges.setdefault(to, {})[frm] = INVERSE.divide(ONE, rate)

    def factor(self, frm: str, to: str) -> Decimal | None:
        """The product along a path from frm to to. The graph has no cycles here."""
        seen = {frm: ONE}
        queue = deque([frm])
        while queue:
            current = queue.popleft()
            if current == to:
                return seen[current]
            for nxt, mult in self._edges.get(current, {}).items():
                if nxt not in seen:
                    seen[nxt] = EXACT.multiply(seen[current], mult)
                    queue.append(nxt)
        return None

    def best_factor(self, frm: str, to: str) -> tuple[Decimal, list[str]] | None:
        """The largest product over every simple path, and that path."""
        best: list = [None, None]
        path = [frm]
        on_path = {frm}

        def walk(current: str, product: Decimal) -> None:
            if current == to:
                if best[0] is None or product > best[0]:
                    best[0], best[1] = product, list(path)
                return
            for nxt, mult in self._edges.get(current, {}).items():
                if nxt not in on_path:
                    on_path.add(nxt)
                    path.append(nxt)
                    walk(nxt, EXACT.multiply(product, mult))
                    path.pop()
                    on_path.discard(nxt)

        walk(frm, ONE)
        return None if best[0] is None else (best[0], best[1])


class CurrencyConverter:
    def __init__(self) -> None:
        self._graph = RateGraph()

    @staticmethod
    def _unknown(*codes: str) -> str | None:
        for code in codes:
            if code not in PRECISION:
                return "ERROR unknown currency " + code
        return None

    # ---- level 1 ----------------------------------------------------------
    def rate(self, frm: str, to: str, rate: str) -> str:
        error = self._unknown(frm, to)
        if error:
            return error
        self._graph.set_rate(frm, to, Decimal(rate))
        return "OK"

    def to_usd(self, amount: str, frm: str) -> str:
        return self.convert(amount, frm, "USD")

    # ---- level 2 ----------------------------------------------------------
    def convert(self, amount: str, frm: str, to: str) -> str:
        error = self._unknown(frm, to)
        if error:
            return error
        factor = self._graph.factor(frm, to)
        if factor is None:
            return "ERROR no rate %s %s" % (frm, to)
        return format_amount(EXACT.multiply(Decimal(amount), factor), to)

    # ---- level 3 ----------------------------------------------------------
    def best(self, amount: str, frm: str, to: str) -> str:
        error = self._unknown(frm, to)
        if error:
            return error
        found = self._graph.best_factor(frm, to)
        if found is None:
            return "ERROR no rate %s %s" % (frm, to)
        product, path = found
        return "%s via %s" % (
            format_amount(EXACT.multiply(Decimal(amount), product), to),
            ">".join(path),
        )
