# Warehouse Reservations

You are given the inventory service for an online store with three
warehouses. At checkout, the store reserves stock for the order: units are
held on the shelf so nobody else can buy them, until the order ships, is
cancelled, or the hold runs out.

There are three stages. Do them in order. Each stage's tests assume the
earlier stages are done.

## Working with the assistant

The assistant panel has two modes. Chat reads the files you share and answers;
it cannot edit files or run commands. Agent reads files, runs `pytest` and
proposes whole-file edits, and an edit lands only when you press Accept.

- Share only what the question needs: the failing test, the code it calls and
  the relevant README section. This usually works better than sharing everything.
- Give the agent one small task at a time, and read every diff before you
  accept it. Never let it edit the tests to make them pass.
- Paste in only the code you decide to keep, and read it before you run it.
- Run `pytest` after every change. A stage is done when its tests pass, not
  when the code looks right.
- Be ready to explain any line the assistant wrote, and why it is in that
  file. This README and the docstrings are the spec. If the assistant and the
  spec disagree, the spec wins.

## Setup

Everything here uses the Python standard library. There is nothing to install.

```
pytest                        # every visible test
pytest -k stage1              # one stage at a time
python main.py                # replay the start of a day and print the stock table
```

## Project layout

| Path | What it holds |
| --- | --- |
| `main.py` | replays two orders against `data/` and prints the stock table |
| `data/warehouses.json` | the three warehouses and their rank |
| `data/stock.csv` | stock per warehouse, SKU and bin |
| `inventory/models.py` | `Warehouse`, `StockLevel`, `Allocation`, `Reservation`, the statuses |
| `inventory/ledger.py` | `StockLedger`: on hand and held per warehouse and SKU |
| `inventory/allocation.py` | `plan_allocation()`: which warehouses an order line ships from |
| `inventory/reservations.py` | `ReservationService`: reserve, release, commit, expire |
| `inventory/loader.py` | reads `data/` into warehouses and a ledger |
| `inventory/report.py` | the stock table `main.py` prints |
| `inventory/clock.py` | `ManualClock` for tests, `SystemClock` for real use |
| `inventory/errors.py` | every error the service raises |
| `tests/` | visible tests, named by stage |

## How stock works

Every (warehouse, SKU) pair has two numbers in the ledger. `on_hand` is what
is on the shelves. `held` is the part of that promised to reservations.
`available = on_hand - held` is what can still be promised. Holding stock does
not move it; shipping does.

An order is a list of `(sku, qty)` lines. `plan_allocation` decides where each
line ships from:

- Warehouses are tried in preference order: lowest `rank` first, equal ranks A
  to Z by code. Newark (rank 1) comes first, then Dallas, then Chicago.
- If one warehouse can cover the whole line, the most preferred such warehouse
  takes all of it.
- Otherwise the line is split, taking everything each warehouse has, in
  preference order, until it is covered.
- A quantity of zero or less raises `InvalidQuantity`, a SKU no warehouse has
  stocked raises `UnknownSku`, and not enough stock in total raises
  `InsufficientStock`.

`reserve(order_id, lines, ttl)` holds every line or none of them. Reservation
ids are `R1`, `R2` and so on, given out only when a reservation succeeds. A
hold lasts `ttl` seconds: it lapses at `created_at + ttl` exactly.

## Stage 1: fix a bug report

> Order O-1042 asked for 3 mugs and 50 tees. There were not enough tees, so
> checkout failed with `InsufficientStock`, which is right. But the 3 mugs
> stayed held. No reservation holds them and nobody can buy them.

`test_stage1_failed_reservation_holds_nothing` and `python main.py` both
reproduce it. `reserve()` already rolls back when a line fails. Find out why
the rollback does not work and fix it at the cause. The docstrings in the
code you change are part of the spec.

## Stage 2: release, commit and expire

`ReservationService` can make reservations but not end them, and
`StockLedger.ship` is a stub. `_find`, `_require_open` and `_return_holds` in
`reservations.py` are already written for these methods to use.

`StockLedger.ship(warehouse, sku, qty)`

- Held units leave the building: `on_hand` and `held` both drop by `qty`.
- Raises `InvalidQuantity` if `qty` is zero or less, or more than is held
  there.

`release(reservation_id)`: the order was cancelled.

- An unknown id raises `ReservationNotFound`.
- A reservation that is not active raises `ReservationClosed`.
- Otherwise every held unit becomes available again and the status is
  `"released"`. A hold that has lapsed but has not been swept by
  `expire_due()` yet can still be released.

`commit(reservation_id)`: the order shipped.

- An unknown id raises `ReservationNotFound`, a reservation that is not active
  raises `ReservationClosed`.
- If the hold has lapsed, give the stock back, set the status to `"expired"`
  and raise `ReservationExpired`.
- Otherwise ship every allocation and set the status to `"committed"`.

`expire_due() -> list[str]`

- Every active reservation whose hold has lapsed gives its stock back and
  becomes `"expired"`.
- Returns their ids in the order the reservations were made. Returns `[]` when
  nothing lapsed.

## Stage 3: backorders

Add backorders, so orders can be taken for stock that is on its way.

1. Add a keyword argument: `reserve(order_id, lines, ttl=DEFAULT_TTL,
   backorder=False)`. With `backorder=False`, nothing changes.
2. With `backorder=True`, a line that cannot be covered in full holds what is
   available now and owes the rest. The part it holds is planned with
   `plan_allocation`, by the same rules as any other line. A line with nothing
   available holds nothing and owes all of it. A bad quantity or an unknown
   SKU still raises, and the reservation is still all or nothing when
   anything raises.
3. A reservation that owes anything has the status `"backordered"`. Add
   `BACKORDERED = "backordered"` to `models.py`, and give `Reservation` a
   `backorders` dict of SKU to units still owed. It is empty when nothing is
   owed.
4. Add `backorders(sku) -> list[tuple[str, int]]` to the service:
   `(reservation id, units owed)` for every backordered reservation that owes
   `sku`, in the order the reservations were made.
5. Add `restock(warehouse, sku, qty) -> list[str]`:
   - An unknown warehouse code raises `UnknownWarehouse`. A quantity of zero
     or less raises `InvalidQuantity`.
   - Add the stock to that warehouse. Then fill backorders for `sku` from that
     warehouse only, oldest reservation first. Each one gets
     `min(owed, available there)`, so a fill can be partial. Stop once that
     warehouse has nothing available.
   - Each fill holds the units and appends a new
     `Allocation(warehouse, sku, qty)` to the end of the reservation's
     allocations.
   - A reservation that owes nothing more becomes `"active"`, and its hold
     starts over: `expires_at` becomes the current time plus the `ttl` it was
     reserved with.
   - Returns the ids of the reservations that received stock, in the order
     they were filled.
6. Only `restock` fills backorders. Stock freed by a release, a commit or an
   expiry stays available for new orders until the next restock.
7. A backordered reservation does not lapse. `expire_due()` skips it, however
   old it is.
8. `commit` on a backordered reservation raises `BackorderPending` and changes
   nothing. Add it to `errors.py` as a subclass of `InventoryError`.
9. `release` on a backordered reservation gives back whatever it holds, sets
   it to `"released"`, and it no longer owes anything.

## Rules

- Do not change the signatures of existing functions and classes. Adding a
  keyword argument with a default is fine.
- Do not edit the tests to make them pass.

## How you are graded

Hidden tests drive the ledger and the service directly, stage by stage. They
check stock levels, statuses, the order of returned ids and the error types.
The tests in `tests/` are a subset of them.
