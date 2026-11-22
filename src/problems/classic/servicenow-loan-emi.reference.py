"""A loan desk: EMI quotes, loans paid month by month, then advance payments.

Money is integer cents. A rate is basis points per year, so 1200 means 12% a
year, and one month's rate is rate_bp / 120000.
"""

import math


class EmiCalculator:
    """Pure math with no state, so a quote can never change a loan."""

    @staticmethod
    def emi(principal: int, rate_bp: int, months: int) -> int:
        if rate_bp == 0:
            return (2 * principal + months) // (2 * months)
        r = rate_bp / 120000
        growth = (1 + r) ** months
        return math.floor(principal * r * growth / (growth - 1) + 0.5)

    @staticmethod
    def interest(balance: int, rate_bp: int) -> int:
        # balance * rate_bp / 120000, rounded half up, in exact integers.
        return (2 * balance * rate_bp + 120000) // 240000


class Loan:
    """Owns its own balance and schedule. The desk only finds it."""

    def __init__(self, customer: str, principal: int, rate_bp: int, months: int) -> None:
        self._customer = customer
        self._rate_bp = rate_bp
        self._balance = principal
        self._left = months
        self._emi = EmiCalculator.emi(principal, rate_bp, months)
        self._interest_paid = 0

    @property
    def balance(self) -> int:
        return self._balance

    @property
    def left(self) -> int:
        return self._left

    @property
    def emi(self) -> int:
        return self._emi

    @property
    def interest_paid(self) -> int:
        return self._interest_paid

    def is_open(self) -> bool:
        return self._left > 0

    def belongs_to(self, customer: str) -> bool:
        return self._customer == customer

    def _is_final(self, interest: int) -> bool:
        return self._left == 1 or self._emi - interest >= self._balance

    def pay(self) -> int:
        interest = EmiCalculator.interest(self._balance, self._rate_bp)
        amount = self._balance + interest if self._is_final(interest) else self._emi
        self._balance -= amount - interest
        self._interest_paid += interest
        self._left = 0 if self._balance == 0 else self._left - 1
        return amount

    def prepay(self, amount: int, keep: str) -> int:
        applied = min(amount, self._balance)
        self._balance -= applied
        if self._balance == 0:
            self._left = 0
        elif keep == 'tenure':
            self._emi = EmiCalculator.emi(self._balance, self._rate_bp, self._left)
        else:
            self._left = self._months_at_current_emi()
        return applied

    def _months_at_current_emi(self) -> int:
        # Replay the payment rule on a copy of the balance until it clears.
        balance, months = self._balance, 0
        while balance > 0:
            months += 1
            interest = EmiCalculator.interest(balance, self._rate_bp)
            balance -= min(self._emi - interest, balance)
        return months


class LoanDesk:
    def __init__(self) -> None:
        self._loans: dict[str, Loan] = {}

    def quote(self, principal: int, rate_bp: int, months: int) -> int:
        return EmiCalculator.emi(principal, rate_bp, months)

    def open_loan(self, loan_id: str, customer: str, principal: int, rate_bp: int, months: int) -> int:
        if loan_id in self._loans:
            raise ValueError('loan already exists')
        if principal <= 0 or months <= 0 or rate_bp < 0:
            raise ValueError('invalid loan terms')
        loan = Loan(customer, principal, rate_bp, months)
        self._loans[loan_id] = loan
        return loan.emi

    def pay(self, loan_id: str) -> int:
        return self._open(loan_id).pay()

    def balance(self, loan_id: str) -> int:
        return self._loans[loan_id].balance

    def installments_left(self, loan_id: str) -> int:
        return self._loans[loan_id].left

    def interest_paid(self, loan_id: str) -> int:
        return self._loans[loan_id].interest_paid

    def loans_of(self, customer: str) -> list[str]:
        # Dicts keep insertion order, which is the order the loans opened.
        return [loan_id for loan_id, loan in self._loans.items()
                if loan.belongs_to(customer) and loan.is_open()]

    def _open(self, loan_id: str) -> Loan:
        loan = self._loans[loan_id]
        if not loan.is_open():
            raise ValueError('loan is closed')
        return loan

    # ---- level 2 ----------------------------------------------------------

    def prepay(self, loan_id: str, amount: int, keep: str) -> int:
        if amount <= 0:
            raise ValueError('amount must be positive')
        return self._open(loan_id).prepay(amount, keep)

    def emi(self, loan_id: str) -> int:
        return self._loans[loan_id].emi
