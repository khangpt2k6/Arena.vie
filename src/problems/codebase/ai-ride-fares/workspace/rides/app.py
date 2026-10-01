from datetime import date
from typing import Callable

from rides.pricing import PricingService
from rides.promos import load_promos
from rides.rates import load_rates
from rides.riders import RiderBook
from rides.surge import Market


def build_service(config_dir: str = "config", today: Callable[[], date] = date.today) -> PricingService:
    """The service wired up from the files in `config_dir`, the way main.py runs it."""
    return PricingService(
        rates=load_rates(f"{config_dir}/rates.json"),
        market=Market(),
        promos=load_promos(f"{config_dir}/promos.json"),
        riders=RiderBook(),
        today=today,
    )
