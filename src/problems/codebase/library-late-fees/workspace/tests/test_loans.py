from datetime import date

import pytest

from library.catalog import Catalog
from library.clock import FixedClock
from library.errors import LoanError
from library.loans import LoanService
from library.members import Members


def make_library():
    catalog = Catalog()
    catalog.add_book("111", "Dune", copies=2)
    members = Members()
    members.add("ana", "Ana")
    members.add("bo", "Bo", tier="premium")
    clock = FixedClock(date(2026, 1, 5))
    return LoanService(catalog, members, clock), catalog, members, clock


def test_checkout_takes_a_copy():
    service, catalog, _members, _clock = make_library()
    service.checkout("ana", "111")
    assert catalog.available("111") == 1


def test_return_puts_the_copy_back():
    service, catalog, _members, _clock = make_library()
    loan = service.checkout("ana", "111")
    service.return_book(loan.loan_id)
    assert catalog.available("111") == 2
    assert service.open_loans("ana") == []


def test_unknown_member_is_refused():
    service, _catalog, _members, _clock = make_library()
    with pytest.raises(LoanError, match="unknown member"):
        service.checkout("zed", "111")


def test_due_date_for_a_standard_member():
    service, _catalog, _members, _clock = make_library()
    loan = service.checkout("ana", "111")
    assert loan.due_on == date(2026, 1, 19)


def test_late_return_is_charged():
    service, _catalog, members, clock = make_library()
    loan = service.checkout("ana", "111")
    clock.advance(16)
    assert service.return_book(loan.loan_id) == 50
    assert members.get("ana").balance_cents == 50
