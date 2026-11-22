class LoanDesk:
    """Quotes EMIs, opens loans, and takes monthly installments.

    Money is integer cents. rate_bp is the yearly rate in basis points, so
    1200 means 12% a year and one month's rate is rate_bp / 120000.
    """

    def __init__(self) -> None:
        raise NotImplementedError

    def quote(self, principal: int, rate_bp: int, months: int) -> int:
        """The EMI for these terms, in cents. Opens nothing."""
        raise NotImplementedError

    def open_loan(self, loan_id: str, customer: str, principal: int, rate_bp: int, months: int) -> int:
        """Open a loan and return its EMI in cents."""
        raise NotImplementedError

    def pay(self, loan_id: str) -> int:
        """Take the next installment and return the amount paid, in cents."""
        raise NotImplementedError

    def balance(self, loan_id: str) -> int:
        """The principal still owed, in cents."""
        raise NotImplementedError

    def installments_left(self, loan_id: str) -> int:
        """How many installments remain. 0 once the loan is paid off."""
        raise NotImplementedError

    def interest_paid(self, loan_id: str) -> int:
        """All interest paid on this loan so far, in cents."""
        raise NotImplementedError

    def loans_of(self, customer: str) -> list[str]:
        """The customer's open loans, in the order they were opened."""
        raise NotImplementedError

    # ---- level 2 ----------------------------------------------------------

    def prepay(self, loan_id: str, amount: int, keep: str) -> int:
        """Pay extra principal now. keep is 'tenure' or 'emi'. Returns the amount applied."""
        raise NotImplementedError

    def emi(self, loan_id: str) -> int:
        """The loan's current EMI, in cents."""
        raise NotImplementedError
