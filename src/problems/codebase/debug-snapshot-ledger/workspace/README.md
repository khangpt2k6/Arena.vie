# Ledger

A ledger that records posted entries, keeps a running balance, and can save
named snapshots to go back to later. Three bug reports came in. Find the cause
of each one and fix it without breaking anything that works today.

## Setup

The environment is ready. Everything used here is in the Python standard
library, so there is nothing to install.

```
python main.py     # post a few entries, restore a snapshot, print the statement
pytest             # run the tests in tests/
```

## Project layout

```
ledger/entry.py        Entry, Snapshot
ledger/ledger.py       Ledger
ledger/statement.py    render_statement
main.py                a short example session
tests/test_ledger.py   tests you can run with pytest
```

## How the ledger should behave

Amounts are integers. Income is positive, spending is negative.

- `post(label, amount)` adds an entry at the end and returns the new balance.
- `balance()` returns the sum of the amounts of the entries the ledger holds.
- `entries()` returns the entry labels, oldest first.
- `snapshot(name)` saves the current entries and balance under `name` and
  returns the number of entries saved. Saving again under a name that is
  already used replaces that snapshot and keeps its place in `names()`.
- `restore(name)` puts the entries and the balance back to what they were when
  the snapshot was saved, and returns the balance. A snapshot can be restored
  more than once. An unknown name changes nothing and returns the current
  balance.
- `undo_last()` removes the most recent entry and returns `True`. If there is
  no entry to remove, it returns `False`.
- `names()` returns the snapshot names in the order they were first saved.

## Bug reports

### 1. Restore keeps later entries

> I saved a snapshot called `month-start`, posted rent and food, then restored
> `month-start`. Rent and food were still on the statement.

`test_restore_goes_back_to_the_snapshot` reproduces this report.

### 2. Balance does not match the entries

> After a restore, the balance at the bottom of the statement does not add up
> to the entries above it.

### 3. Undo on an empty ledger

> Calling undo on an empty ledger says it worked.

There are no tests for reports 2 and 3 yet.

## Your task

Fix the three bugs in the code, not in the tests. Change only what is needed.

Some bugs hide others: fixing one can make a different report show up.

## How you are graded

Hidden tests call `Ledger` directly and check every return value, the entries
and the balance. Some of them already pass on the code you were given and must
still pass after your fix. The tests in `tests/` are a subset of them.
