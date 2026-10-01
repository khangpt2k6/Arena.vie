from decimal import Decimal

# (lowest demand ratio, multiplier), lowest first. The demand ratio is open
# requests per available driver in a zone.
SURGE_STEPS = [
    (Decimal("1.5"), Decimal("1.2")),
    (Decimal("2"), Decimal("1.5")),
    (Decimal("3"), Decimal("2.0")),
]
NO_SURGE = Decimal("1")
MAX_SURGE = SURGE_STEPS[-1][1]


def surge_multiplier(open_requests: int, available_drivers: int) -> Decimal:
    """The multiplier for one zone's demand.

    The highest step whose ratio is reached wins. With no drivers at all, any
    open request means the top step.
    """
    if available_drivers <= 0:
        return MAX_SURGE if open_requests > 0 else NO_SURGE
    ratio = Decimal(open_requests) / available_drivers
    multiplier = NO_SURGE
    for threshold, step in SURGE_STEPS:
        if ratio >= threshold:
            multiplier = step
    return multiplier


class Market:
    """Live demand per zone, as last reported by dispatch."""

    def __init__(self):
        self._multipliers: dict[str, Decimal] = {}

    def update(self, zone: str, open_requests: int, available_drivers: int) -> None:
        self._multipliers[zone] = surge_multiplier(open_requests, available_drivers)

    def multiplier(self, zone: str) -> Decimal:
        """The zone's multiplier right now. A zone dispatch never reported is not surging."""
        return self._multipliers.get(zone, NO_SURGE)
