"""Every error the pricing service raises on purpose.

Callers that only care whether a quote worked catch PricingError.
"""


class PricingError(Exception):
    """Base class for every error in this package."""


class UnknownProduct(PricingError):
    """The request names a product that has no rate card."""


class PromoError(PricingError):
    """A promo code cannot be used on this ride."""


class UnknownPromo(PromoError):
    """No promo has this code."""


class PromoExpired(PromoError):
    """The promo's last valid day has passed."""


class PromoNotEligible(PromoError):
    """The rider or the fare does not meet one of the promo's conditions."""


class PromoUsedUp(PromoError):
    """The rider has already used this promo as many times as it allows."""


class UnknownQuote(PricingError):
    """No quote has this id."""


class TripAlreadyCompleted(PricingError):
    """The trip for this quote has already been settled."""
