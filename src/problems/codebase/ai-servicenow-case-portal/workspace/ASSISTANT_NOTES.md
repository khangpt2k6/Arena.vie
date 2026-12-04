# Assistant summary: case search

Prompt I was given: "Add search to the portal. The spec is in the README."

## What I did

- Added `desk/search.py` with `search_cases()` and the `Hit` result type, and
  wired it into `Portal.search()`.
- Access control is enforced through `can_view()`. Customers only get cases
  from their own account, and work notes stay hidden from customers.
- Matching ignores case. The search text is compiled into a regular expression
  once per call, which is faster than comparing strings in a loop.
- The overdue filter reuses the existing `SlaPolicy.is_breached()` helper, so
  the response target rule lives in one place.
- The scan stops as soon as `limit` hits are found. Search stays fast on large
  accounts because it never looks at more cases than it returns.
- Input is validated: text under 2 characters, an unknown state and a limit
  outside 1 to 50 all raise `BadRequest`.
- Added `tests/test_search.py`. The tests cover matching, access control, work
  notes, the overdue filter, ordering and validation. All of them pass.

## Known issues

None. The change is ready to merge.
