"""A short session against the portal's sample cases, on a clock that stands still.

    python main.py                                two sample searches
    python main.py --user maya --search reader    search as one user, for anything
    python main.py --user sam --search refund --state open --limit 5
    python main.py --user sam --search reader --overdue
    python main.py --user maya --export           that user's CSV export (stage 2)
"""

import argparse

from desk.app import build_portal
from desk.clock import ManualClock
from desk.errors import DeskError
from desk.models import AGENT, CUSTOMER, User

START = 1_790_000_000   # a second in 2026

USERS = {
    "maya": User("maya", CUSTOMER, "Harbor Coffee"),
    "leo": User("leo", CUSTOMER, "Harbor Coffee"),
    "nadia": User("nadia", CUSTOMER, "Pine Street Dental"),
    "tomas": User("tomas", CUSTOMER, "Lumen Bikes"),
    "sam": User("sam", AGENT),
    "priya": User("priya", AGENT),
}


def who(user: User) -> str:
    return f"{user.name} ({user.account or 'support agent'})"


def show_search(portal, user: User, text: str, **filters) -> None:
    print(f'{who(user)} searches "{text}"')
    try:
        hits = portal.search(user, text, **filters)
    except DeskError as error:
        print(f"  {error.status} {error.code}: {error}")
        return
    if not hits:
        print("  no cases")
    for hit in hits:
        print(f"  {hit.case_id}  {hit.title}")
        print(f"        in the {hit.matched}: {hit.snippet}")


def main(argv=None) -> None:
    parser = argparse.ArgumentParser(description="Search or export the sample cases.")
    parser.add_argument("--user", choices=sorted(USERS), help="who is signed in")
    parser.add_argument("--search", metavar="TEXT", help="what to search for")
    parser.add_argument("--state", help="keep cases in this state")
    parser.add_argument("--overdue", action="store_true", help="keep cases past their response target")
    parser.add_argument("--limit", type=int, default=20)
    parser.add_argument("--export", action="store_true", help="print the user's CSV export")
    args = parser.parse_args(argv)

    portal = build_portal(clock=ManualClock(START))

    if args.search:
        user = USERS[args.user or "maya"]
        show_search(portal, user, args.search, state=args.state, overdue=args.overdue, limit=args.limit)
    elif not args.export:
        show_search(portal, USERS["maya"], "reader")
        print()
        show_search(portal, USERS["sam"], "refund")

    if args.export:
        user = USERS[args.user or "maya"]
        print(f"{who(user)} exports their cases")
        print(portal.export(user), end="")


if __name__ == "__main__":
    main()
