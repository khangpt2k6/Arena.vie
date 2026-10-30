"""Every error the expense service raises on purpose.

Callers that only care whether a run worked catch ExpenseError.
"""


class ExpenseError(Exception):
    """Base class for every error in this package."""


class UnknownCurrency(ExpenseError):
    """An expense is in a currency config/rates.json has no rate for."""


class UnknownTrip(ExpenseError):
    """An expense names a trip that does not exist."""


class PolicyError(ExpenseError):
    """The policy config cannot be used.

    `rule_id` is the id of the top level rule the problem is in, or None when
    the problem is with the policy as a whole.
    """

    def __init__(self, rule_id: str | None, reason: str):
        where = f"rule {rule_id}" if rule_id is not None else "policy"
        super().__init__(f"{where}: {reason}")
        self.rule_id = rule_id
        self.reason = reason
