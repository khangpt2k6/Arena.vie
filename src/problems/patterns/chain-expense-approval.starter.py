class ExpenseRequest:
    """The judge reads self.trail directly, so that name is part of the contract."""

    def __init__(self, request_id: str, requester: str, amount: int, category: str) -> None:
        self.request_id = request_id
        self.requester = requester
        self.amount = int(amount)
        self.category = category
        self.trail = []


class Handler:
    """The link. Every handler in the chain is exactly this shape."""

    def __init__(self, name: str) -> None:
        raise NotImplementedError

    def set_next(self, handler):
        """Returns the handler that was passed in, so links chain."""
        raise NotImplementedError

    def handle(self, request: ExpenseRequest) -> str:
        raise NotImplementedError


class AmountApprover(Handler):
    def __init__(self, name: str, limit: int) -> None:
        raise NotImplementedError


class ComplianceCheck(Handler):
    def __init__(self, name: str, blocked: list) -> None:
        raise NotImplementedError


class BudgetPool(Handler):
    def __init__(self, name: str, budget: int) -> None:
        raise NotImplementedError

    @property
    def remaining(self) -> int:
        raise NotImplementedError
