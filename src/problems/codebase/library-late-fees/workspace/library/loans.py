from dataclasses import dataclass
from datetime import date, timedelta
from itertools import count

from library.catalog import Catalog
from library.errors import LoanError
from library.members import Members
from library.policy import LOAN_DAYS


@dataclass
class Loan:
    loan_id: int
    member_id: str
    isbn: str
    borrowed_on: date
    due_on: date
    returned_on: date | None = None


class LoanService:
    """Checks books out to members and takes them back."""

    def __init__(self, catalog: Catalog, members: Members, clock):
        self._catalog = catalog
        self._members = members
        self._clock = clock
        self._loans: dict[int, Loan] = {}
        self._ids = count(1)

    def checkout(self, member_id: str, isbn: str) -> Loan:
        member = self._members.get(member_id)
        self._catalog.take(isbn)
        today = date.today()
        loan = Loan(
            loan_id=next(self._ids),
            member_id=member.member_id,
            isbn=isbn,
            borrowed_on=today,
            due_on=today + timedelta(days=LOAN_DAYS[member.tier]),
        )
        self._loans[loan.loan_id] = loan
        return loan

    def return_book(self, loan_id: int) -> int:
        """Take a book back. Returns the late fee charged, in cents."""
        loan = self._loan(loan_id)
        loan.returned_on = self._clock.today()
        self._catalog.put_back(loan.isbn)
        return 0

    def open_loans(self, member_id: str) -> list[Loan]:
        """Loans the member has not returned yet, oldest first."""
        return [
            loan
            for loan in self._loans.values()
            if loan.member_id == member_id and loan.returned_on is None
        ]

    def _loan(self, loan_id: int) -> Loan:
        loan = self._loans.get(loan_id)
        if loan is None:
            raise LoanError(f"unknown loan: {loan_id}")
        return loan
