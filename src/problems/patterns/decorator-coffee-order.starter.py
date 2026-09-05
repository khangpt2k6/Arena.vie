class Beverage:
    """The contract. A drink and an add on are the same shape to the caller."""

    def cost(self) -> float:
        raise NotImplementedError

    def description(self) -> str:
        raise NotImplementedError


class Espresso(Beverage):
    def cost(self) -> float:
        raise NotImplementedError

    def description(self) -> str:
        raise NotImplementedError


class HouseBlend(Beverage):
    def cost(self) -> float:
        raise NotImplementedError

    def description(self) -> str:
        raise NotImplementedError


class DarkRoast(Beverage):
    def cost(self) -> float:
        raise NotImplementedError

    def description(self) -> str:
        raise NotImplementedError


class Milk(Beverage):
    def __init__(self, beverage) -> None:
        raise NotImplementedError

    def cost(self) -> float:
        raise NotImplementedError

    def description(self) -> str:
        raise NotImplementedError


class Mocha(Beverage):
    def __init__(self, beverage) -> None:
        raise NotImplementedError

    def cost(self) -> float:
        raise NotImplementedError

    def description(self) -> str:
        raise NotImplementedError


class Whip(Beverage):
    def __init__(self, beverage) -> None:
        raise NotImplementedError

    def cost(self) -> float:
        raise NotImplementedError

    def description(self) -> str:
        raise NotImplementedError


class Discount(Beverage):
    def __init__(self, beverage, percent: int) -> None:
        raise NotImplementedError

    def cost(self) -> float:
        raise NotImplementedError

    def description(self) -> str:
        raise NotImplementedError
