"""Salary lookups are slow against the real HR API, so a run remembers them.

`clear` is called at the start of every run, so nothing carries from one run
to the next.
"""

from .rates import rate_on

_rates = {}


def cached_rate(employee, day):
    key = (employee.id, day)
    if key not in _rates:
        _rates[key] = rate_on(employee.history, day)
    return _rates[key]


def clear():
    _rates.clear()
