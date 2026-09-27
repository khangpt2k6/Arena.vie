from datetime import date

import pytest

from library.catalog import Catalog
from library.clock import FixedClock
from library.errors import LoanError
from library.loans import LoanService
from library.members import Members


def make_library(copies=2):
    catalog = Catalog()
    catalog.add_book("111", "Dune", copies=copies)
    catalog.add_book("222", "Emma", copies=5)
    members = Members()
    members.add("ana", "Ana")
    members.add("bo", "Bo", tier="premium")
    clock = FixedClock(date(2026, 3, 10))
    return LoanService(catalog, members, clock), catalog, members, clock


def test_second_return_is_refused():
    service, catalog, _members, _clock = make_library()
    loan = service.checkout("ana", "111")
    service.return_book(loan.loan_id)
    with pytest.raises(LoanError, match="^loan already returned$"):
        service.return_book(loan.loan_id)
    assert catalog.available("111") == 2


def test_second_late_return_does_not_charge_twice():
    service, _catalog, members, clock = make_library()
    loan = service.checkout("ana", "111")
    clock.advance(20)
    service.return_book(loan.loan_id)
    with pytest.raises(LoanError):
        service.return_book(loan.loan_id)
    assert members.get("ana").balance_cents == 150


def test_due_dates_follow_the_clock():
    service, _catalog, _members, clock = make_library()
    first = service.checkout("ana", "111")
    clock.advance(3)
    second = service.checkout("bo", "222")
    assert (first.borrowed_on, first.due_on) == (date(2026, 3, 10), date(2026, 3, 24))
    assert (second.borrowed_on, second.due_on) == (date(2026, 3, 13), date(2026, 4, 3))


def test_on_time_return_is_free():
    service, _catalog, members, clock = make_library()
    loan = service.checkout("ana", "111")
    clock.advance(14)
    assert service.return_book(loan.loan_id) == 0
    assert members.get("ana").balance_cents == 0


def test_standard_fee_per_day():
    service, _catalog, members, clock = make_library()
    loan = service.checkout("ana", "111")
    clock.advance(17)
    assert service.return_book(loan.loan_id) == 75
    assert members.get("ana").balance_cents == 75


def test_premium_fee_per_day():
    service, _catalog, members, clock = make_library()
    loan = service.checkout("bo", "111")
    clock.advance(25)
    assert service.return_book(loan.loan_id) == 40
    assert members.get("bo").balance_cents == 40


def test_fee_is_capped_per_loan():
    service, _catalog, members, clock = make_library()
    loan = service.checkout("ana", "111")
    clock.advance(14 + 60)
    assert service.return_book(loan.loan_id) == 1000
    assert members.get("ana").balance_cents == 1000


def test_fees_add_up_across_loans():
    service, _catalog, members, clock = make_library()
    first = service.checkout("bo", "111")
    second = service.checkout("bo", "222")
    clock.advance(23)
    assert service.return_book(first.loan_id) == 20
    assert service.return_book(second.loan_id) == 20
    assert members.get("bo").balance_cents == 40


def test_balance_over_limit_blocks_checkout():
    service, catalog, members, _clock = make_library()
    members.get("ana").balance_cents = 501
    with pytest.raises(LoanError, match="^balance too high$"):
        service.checkout("ana", "111")
    assert catalog.available("111") == 2
    assert service.open_loans("ana") == []


def test_balance_at_limit_is_allowed():
    service, catalog, members, _clock = make_library()
    members.get("ana").balance_cents = 500
    service.checkout("ana", "111")
    assert catalog.available("111") == 1


def test_late_fees_can_block_the_next_checkout():
    service, _catalog, _members, clock = make_library()
    loan = service.checkout("ana", "111")
    clock.advance(14 + 21)
    assert service.return_book(loan.loan_id) == 525
    with pytest.raises(LoanError, match="balance too high"):
        service.checkout("ana", "222")


def test_unknown_loan_is_refused():
    service, _catalog, _members, _clock = make_library()
    with pytest.raises(LoanError, match="unknown loan: 9"):
        service.return_book(9)
