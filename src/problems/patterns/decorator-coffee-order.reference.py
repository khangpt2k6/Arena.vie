class Beverage:
    """The contract. Nothing here knows whether it wraps a drink or another add on."""

    def cost(self) -> float:
        raise NotImplementedError

    def description(self) -> str:
        raise NotImplementedError


class Espresso(Beverage):
    def cost(self) -> float:
        return 1.99

    def description(self) -> str:
        return 'Espresso'


class HouseBlend(Beverage):
    def cost(self) -> float:
        return 0.89

    def description(self) -> str:
        return 'House Blend'


class DarkRoast(Beverage):
    def cost(self) -> float:
        return 1.05

    def description(self) -> str:
        return 'Dark Roast'


class Condiment(Beverage):
    """Every add on holds a beverage and adds a flat surcharge."""

    label = ''
    surcharge = 0.0

    def __init__(self, beverage) -> None:
        self._beverage = beverage

    def cost(self) -> float:
        return self._beverage.cost() + self.surcharge

    def description(self) -> str:
        return self._beverage.description() + ', ' + self.label


class Milk(Condiment):
    label = 'Milk'
    surcharge = 0.30


class Mocha(Condiment):
    label = 'Mocha'
    surcharge = 0.45


class Whip(Condiment):
    label = 'Whip'
    surcharge = 0.35


class Discount(Beverage):
    """Multiplicative rather than additive, so the wrapping order is visible."""

    def __init__(self, beverage, percent: int) -> None:
        self._beverage = beverage
        self._percent = int(percent)

    def cost(self) -> float:
        return self._beverage.cost() * (1.0 - self._percent / 100.0)

    def description(self) -> str:
        return '%s, -%d%%' % (self._beverage.description(), self._percent)
