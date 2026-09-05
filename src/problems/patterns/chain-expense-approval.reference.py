class ExpenseRequest:
    def __init__(self, request_id: str, requester: str, amount: int, category: str) -> None:
        self.request_id = request_id
        self.requester = requester
        self.amount = int(amount)
        self.category = category
        self.trail = []


class Handler:
    """Records the visit, asks the subclass, and passes the request on."""

    def __init__(self, name: str) -> None:
        self.name = name
        self._next = None

    def set_next(self, handler):
        self._next = handler
        return handler

    def handle(self, request: ExpenseRequest) -> str:
        request.trail.append(self.name)
        decision = self.decide(request)
        if decision is not None:
            return decision
        if self._next is None:
            return 'DENIED'
        return self._next.handle(request)

    def decide(self, request: ExpenseRequest):
        """None means 'not mine', which is the signal to pass it on."""
        return None


class AmountApprover(Handler):
    def __init__(self, name: str, limit: int) -> None:
        Handler.__init__(self, name)
        self.limit = int(limit)

    def decide(self, request: ExpenseRequest):
        if request.amount <= self.limit:
            return 'APPROVED by ' + self.name
        return None


class ComplianceCheck(Handler):
    """Never approves. It can only veto or step aside."""

    def __init__(self, name: str, blocked: list) -> None:
        Handler.__init__(self, name)
        self.blocked = set(blocked)

    def decide(self, request: ExpenseRequest):
        if request.category in self.blocked:
            return 'REJECTED by ' + self.name
        return None


class BudgetPool(Handler):
    def __init__(self, name: str, budget: int) -> None:
        Handler.__init__(self, name)
        self._remaining = int(budget)

    @property
    def remaining(self) -> int:
        return self._remaining

    def decide(self, request: ExpenseRequest):
        if request.amount <= self._remaining:
            self._remaining -= request.amount
            return 'APPROVED by ' + self.name
        return None
