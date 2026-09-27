from shop.pricing.rules.base import Rule
from shop.pricing.rules.bulk import BulkDiscount
from shop.pricing.rules.buy_x_get_y import BuyXGetY
from shop.pricing.rules.percent_off import PercentOff

# Rule type name, as written in config/rules.json, to the class that implements it.
RULE_TYPES = {
    "percent_off": PercentOff,
    "bulk": BulkDiscount,
    "buy_x_get_y": BuyXGetY,
}


def build_rules(config: list[dict]) -> list[Rule]:
    """Turn config entries into Rule objects.

    Each entry is a dict with a "type" key. Every other key is passed to the
    rule's constructor as a keyword argument.
    """
    rules = []
    for entry in config:
        options = dict(entry)
        kind = options.pop("type")
        if kind not in RULE_TYPES:
            raise ValueError(f"unknown rule type: {kind}")
        rules.append(RULE_TYPES[kind](**options))
    return rules
