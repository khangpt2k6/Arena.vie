from dataclasses import dataclass

from library.errors import LoanError

TIERS = ("standard", "premium")


@dataclass
class Member:
    member_id: str
    name: str
    tier: str = "standard"
    balance_cents: int = 0  # money the member owes the library


class Members:
    """Every registered member, by id."""

    def __init__(self):
        self._members: dict[str, Member] = {}

    def add(self, member_id: str, name: str, tier: str = "standard") -> Member:
        if tier not in TIERS:
            raise LoanError(f"unknown tier: {tier}")
        member = Member(member_id, name, tier)
        self._members[member_id] = member
        return member

    def get(self, member_id: str) -> Member:
        member = self._members.get(member_id)
        if member is None:
            raise LoanError(f"unknown member: {member_id}")
        return member
