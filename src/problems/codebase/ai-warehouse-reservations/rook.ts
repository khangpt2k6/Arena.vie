import type { RookEdit, RookScript } from '../../../lib/rook/types'

// Whatever somebody wrote by hand stays the way they wrote it. An edit whose
// work is already done changes nothing, and Rook moves on to the next step.

// ---------------------------------------------------------------- stage 1

const SNAPSHOT: RookEdit = {
  kind: 'swap',
  text: '        return dict(self._levels)\n',
  with: `        # A StockLevel can change, so copying the dict alone would share every one of them.
        return {key: StockLevel(level.on_hand, level.held) for key, level in self._levels.items()}
`,
  optional: true,
}

const restore = (was: string, now: string): RookEdit => ({
  kind: 'swap',
  text: `        self._levels = ${was}\n`,
  with: now,
  optional: true,
})

const RESTORED = `        # Copied again, or the next hold would write into the snapshot.
        self._levels = {key: StockLevel(level.on_hand, level.held) for key, level in snapshot.items()}
`

/** From the starter, or on top of a merged second take. */
const ROLLBACK: RookEdit[] = [SNAPSHOT, restore('dict(snapshot)', RESTORED), restore('snapshot', RESTORED)]

// ---------------------------------------------------------------- stage 2

/** Writes a Stage 2 method that is still a stub. */
const fill = (does: string, body: string): RookEdit => ({
  kind: 'swap',
  text: `        """${does} "Stage 2" in README.md has the rules."""\n        # TODO(stage 2)\n        raise NotImplementedError\n`,
  with: `        """${does} "Stage 2" in README.md has the rules."""\n${body}`,
  optional: true,
})

const SHIP: RookEdit[] = [
  fill(
    'Held units leave the building.',
    `        # The limits are the ones unhold checks.
        self.unhold(warehouse, sku, qty)
        self._level(warehouse, sku).on_hand -= qty
`,
  ),
]

const lapsed = (which: string) => `        if ${which}reservation.is_expired(self.clock.now()):
            # Too late. The stock goes back before the error, so nothing stays held.
            self._return_holds(reservation)
            reservation.status = EXPIRED
            raise ReservationExpired(reservation.id)
`
const LAPSED = lapsed('')
/** What Stage 3 makes of a lapse check that was merged into the helper. */
const LAPSED_ACTIVE = lapsed('reservation.status == ACTIVE and ')
const OPEN = '        self._require_open(reservation)\n'
const CLOSED = '            raise ReservationClosed(f"{reservation.id} is {reservation.status}")\n'
const SHIP_ALL = `        for allocation in reservation.allocations:
            self.ledger.ship(allocation.warehouse, allocation.sku, allocation.qty)
`

const lifecycleEdits = (lapsedInCommit: string): RookEdit[] => [
  { kind: 'swap', text: 'ReservationClosed, ', with: 'ReservationClosed, ReservationExpired, ', unless: 'ReservationExpired' },
  ...['RELEASED', 'EXPIRED', 'COMMITTED'].map(
    (status): RookEdit => ({ kind: 'swap', text: 'import ACTIVE, ', with: `import ACTIVE, ${status}, `, unless: status }),
  ),
  fill(
    'The order was cancelled.',
    `        reservation = self._find(reservation_id)
${OPEN}        self._return_holds(reservation)
        reservation.status = RELEASED
`,
  ),
  fill(
    'The order shipped.',
    `        reservation = self._find(reservation_id)
${OPEN}${lapsedInCommit}${SHIP_ALL}        reservation.status = COMMITTED
`,
  ),
  fill(
    'Take back every lapsed hold.',
    `        now = self.clock.now()
        expired = []
        for reservation in self._reservations.values():
            if reservation.status == ACTIVE and reservation.is_expired(now):
                self._return_holds(reservation)
                reservation.status = EXPIRED
                expired.append(reservation.id)
        return expired
`,
  ),
]

const LIFECYCLE: RookEdit[] = [
  ...lifecycleEdits(LAPSED),
  // On top of a merged first take: the check moves from the helper to commit.
  { kind: 'swap', text: OPEN + SHIP_ALL, with: OPEN + LAPSED + SHIP_ALL, optional: true },
  { kind: 'swap', text: CLOSED + LAPSED, with: CLOSED, optional: true },
  { kind: 'swap', text: CLOSED + LAPSED_ACTIVE, with: CLOSED, optional: true },
]

// ---------------------------------------------------------------- stage 3

const MODELS: RookEdit[] = [
  { kind: 'imports', from: 'dataclasses', names: ['field'] },
  {
    kind: 'swap',
    text: '# Reservation statuses. Only an active reservation holds stock.\n',
    with: '# Reservation statuses. Only active and backordered reservations can hold stock.\n',
    unless: 'BACKORDERED = ',
    optional: true,
  },
  {
    kind: 'swap',
    text: 'ACTIVE = "active"\n',
    with: 'ACTIVE = "active"\nBACKORDERED = "backordered"\n',
    unless: 'BACKORDERED = ',
  },
  {
    kind: 'swap',
    text: '    status: str = ACTIVE\n',
    with: '    status: str = ACTIVE\n    backorders: dict[str, int] = field(default_factory=dict)   # sku to units still owed\n',
    unless: '    backorders:',
  },
  {
    kind: 'swap',
    text: '    status: str = ACTIVE\n',
    with: '    status: str = ACTIVE\n    ttl: int = 0   # seconds, as passed to reserve()\n',
    unless: '    ttl:',
  },
]

const LAST_ERROR = '    """The reservation\'s hold ran out before it was committed."""\n'

const ERRORS: RookEdit[] = [
  {
    kind: 'swap',
    text: LAST_ERROR,
    with: `${LAST_ERROR}

class BackorderPending(InventoryError):
    """The reservation still owes stock, so it cannot ship yet."""
`,
    unless: 'class BackorderPending',
  },
]

const RESERVE: RookEdit[] = [
  { kind: 'imports', from: 'inventory.allocation', names: ['check_line', 'plan_allocation'] },
  { kind: 'imports', from: 'inventory.errors', names: ['BackorderPending', 'ReservationExpired'] },
  { kind: 'imports', from: 'inventory.models', names: ['BACKORDERED', 'COMMITTED', 'EXPIRED', 'RELEASED'] },
  // reserve() changes in pieces, so whatever Stage 1 did to its rollback stays.
  // One that already takes backorders is left alone, because half of each would be wrong.
  {
    kind: 'swap',
    text: '    def reserve(self, order_id: str, lines: list[tuple[str, int]], ttl: int = DEFAULT_TTL) -> Reservation:\n',
    with: `    def reserve(
        self,
        order_id: str,
        lines: list[tuple[str, int]],
        ttl: int = DEFAULT_TTL,
        backorder: bool = False,
    ) -> Reservation:
`,
  },
  {
    kind: 'swap',
    text: '        to how it was and the error propagates.\n',
    with: `        to how it was and the error propagates. With \`backorder\`, a line that
        is short holds what there is and owes the rest.
`,
    optional: true,
  },
  {
    kind: 'swap',
    text: '        allocations = []\n',
    with: '        allocations = []\n        owed: dict[str, int] = {}\n',
  },
  {
    kind: 'swap',
    text: '                for allocation in plan_allocation(self.ledger, self.warehouses, sku, qty):\n',
    with: `                take = qty
                if backorder:
                    # A bad line is still an error, backorder or not.
                    check_line(self.ledger, sku, qty)
                    take = min(qty, self.ledger.total_available(sku))
                    if take < qty:
                        owed[sku] = owed.get(sku, 0) + qty - take
                    if take == 0:
                        continue
                for allocation in plan_allocation(self.ledger, self.warehouses, sku, take):
`,
  },
  {
    kind: 'swap',
    text: '            expires_at=now + ttl,\n',
    with: `            expires_at=now + ttl,
            status=BACKORDERED if owed else ACTIVE,
            ttl=ttl,
            backorders=owed,
`,
  },
  {
    kind: 'define',
    name: 'ReservationService.release',
    code: `
def release(self, reservation_id: str) -> None:
    """The order was cancelled. "Stage 2" in README.md has the rules."""
    reservation = self._find(reservation_id)
    self._require_open(reservation)
    self._return_holds(reservation)
    reservation.backorders.clear()
    reservation.status = RELEASED
`,
  },
  {
    kind: 'define',
    name: 'ReservationService.commit',
    code: `
def commit(self, reservation_id: str) -> None:
    """The order shipped. "Stage 2" in README.md has the rules."""
    reservation = self._find(reservation_id)
    if reservation.status == BACKORDERED:
        raise BackorderPending(reservation.id)
    self._require_open(reservation)
    for allocation in reservation.allocations:
        self.ledger.ship(allocation.warehouse, allocation.sku, allocation.qty)
    reservation.status = COMMITTED
`,
  },
  {
    kind: 'define',
    name: 'ReservationService.backorders',
    after: 'expire_due',
    code: `
def backorders(self, sku: str) -> list[tuple[str, int]]:
    """(reservation id, units owed) for every reservation that owes \`sku\`, oldest first."""
    return [
        (reservation.id, reservation.backorders[sku])
        for reservation in self._reservations.values()
        if reservation.status == BACKORDERED and sku in reservation.backorders
    ]
`,
  },
  {
    kind: 'swap',
    text: '        """Raise ReservationClosed unless the reservation still holds stock."""\n',
    with: '        """Raise ReservationClosed if the reservation was released, committed or expired."""\n',
    optional: true,
  },
  {
    kind: 'swap',
    text: '        if reservation.status != ACTIVE:\n',
    with: '        if reservation.status not in (ACTIVE, BACKORDERED):\n',
  },
  // The check for a hold that ran out is in commit, or still in the helper when
  // the first lifecycle take was merged. There it must not reach a backorder.
  { kind: 'swap', text: CLOSED + LAPSED, with: CLOSED + LAPSED_ACTIVE, optional: true },
  { kind: 'swap', text: OPEN + SHIP_ALL, with: OPEN + LAPSED + SHIP_ALL, unless: CLOSED + LAPSED_ACTIVE },
]

const DELIVERY = `        left = qty
        for reservation_id, owed in self.backorders(sku):
            if left == 0:
                break
            take = min(owed, left)
            left -= take
            reservation = self._find(reservation_id)
            self.ledger.hold(warehouse, sku, take)
            reservation.allocations.append(Allocation(warehouse, sku, take))
`

const ANYWHERE = `        for reservation_id, owed in self.backorders(sku):
            take = min(owed, self.ledger.total_available(sku))
            if take == 0:
                break
            reservation = self._find(reservation_id)
            for allocation in plan_allocation(self.ledger, self.warehouses, sku, take):
                self.ledger.hold(allocation.warehouse, allocation.sku, allocation.qty)
                reservation.allocations.append(allocation)
`

const THERE = `        for reservation_id, owed in self.backorders(sku):
            take = min(owed, self.ledger.available(warehouse, sku))
            if take == 0:
                break
            reservation = self._find(reservation_id)
            self.ledger.hold(warehouse, sku, take)
            reservation.allocations.append(Allocation(warehouse, sku, take))
`

const FIND = '    def _find(self, reservation_id: str) -> Reservation:\n'

/** Writes restock(), or changes the loop of one of the takes before it. */
const restockEdits = (loop: string, models: string[], before: string[]): RookEdit[] => [
  { kind: 'imports', from: 'inventory.errors', names: ['UnknownWarehouse'] },
  { kind: 'imports', from: 'inventory.models', names: models },
  ...before.map((was): RookEdit => ({ kind: 'swap', text: was, with: loop, optional: true })),
  {
    kind: 'swap',
    text: FIND,
    with: `    def restock(self, warehouse: str, sku: str, qty: int) -> list[str]:
        """New stock arrives at \`warehouse\`. "Stage 3" in README.md has the rules."""
        if warehouse not in {known.code for known in self.warehouses}:
            raise UnknownWarehouse(warehouse)
        self.ledger.add_stock(warehouse, sku, qty)

        filled = []
${loop}            if take == owed:
                del reservation.backorders[sku]
            else:
                reservation.backorders[sku] = owed - take
            if not reservation.backorders:
                # Nothing owed anymore, so the hold starts now.
                reservation.status = ACTIVE
                reservation.expires_at = self.clock.now() + reservation.ttl
            filled.append(reservation_id)
        return filled

${FIND}`,
    unless: 'def restock(',
  },
]

const RESTOCK = restockEdits(THERE, ['Allocation'], [DELIVERY, ANYWHERE])

/**
 * The stage with the most cues in a prompt wins, and a repeated cue counts each
 * time. Stage 3 is often about stock that a release or an expiry gave back, so
 * its own words have to outweigh those two.
 */
const times = (count: number, cues: string[]) => Array.from({ length: count }, () => cues).flat()

export const rook: RookScript = {
  slug: 'ai-warehouse-reservations',
  stages: [
    {
      stage: 1,
      cues: [
        ...times(3, ['stage1_']),
        'rollback', 'roll back', 'rolls back', 'rolled back', 'rolling back', 'snapshot', 'restor', 'copy', 'copies', 'copied', 'levels are shared',
        'root cause', 'the cause', 'actual cause', 'real cause', 'workaround', 'work around', 'worked around', 'works around', 'symptom',
        'bug is in the ledger', 'problem is in the ledger', 'fix it in the ledger', 'fix it in stockledger', 'fix the ledger', 'fix ledger',
        'look at the ledger', 'hides the bug', 'bandaid', 'band-aid',
        'bug report', '1042', '3 mugs', 'still held', 'stay held', 'stays held', 'not undone',
        'order fails', 'checkout fails', 'line fails', 'failed order', 'failed reservation',
      ],
      explain:
        'The rollback in the bug report is two calls: `snapshot` before the first hold, and `restore` when a line fails. The 3 mugs stayed held all the same, so what went back was not the old numbers. Both methods are in `inventory/ledger.py`, and the README counts their docstrings as part of the spec.',
      steps: [
        {
          id: 'rollback',
          takes: [
            {
              id: 'rollback-unhold',
              path: 'inventory/reservations.py',
              read: ['inventory/reservations.py'],
              say: 'The rollback runs, and the mugs are still held after it, so putting the snapshot back does not undo a hold. `reserve()` knows what this order took, so it takes that back itself now: one `unhold` per allocation, then the error goes out. It needs no copy of the whole ledger for that.',
              why: 'Take back every hold of a failed order.',
              edits: [
                { kind: 'swap', text: '        snapshot = self.ledger.snapshot()\n', with: '', optional: true },
                {
                  kind: 'swap',
                  text: '            self.ledger.restore(snapshot)\n',
                  with: `            for allocation in allocations:
                self.ledger.unhold(allocation.warehouse, allocation.sku, allocation.qty)
`,
                },
              ],
              flawed: true,
              theme: 'state',
              culprit: 'for allocation in allocations:',
              note: 'It works around the rollback and leaves it broken. Hold 4 mugs after a `snapshot()` and the snapshot says 4 are held, which its docstring rules out. The README asks why the rollback does not work and wants the fix at the cause.',
            },
            {
              id: 'rollback-snapshot',
              path: 'inventory/ledger.py',
              read: ['inventory/ledger.py'],
              say: 'The cause is in the ledger, so the fix goes there. `dict(self._levels)` makes a new dict around the same `StockLevel` objects, and every hold after the snapshot changes the snapshot too. `snapshot` copies each level now, and `restore` puts those copies back as they are.',
              why: 'Copy the levels, not only the dict around them.',
              edits: [SNAPSHOT, restore('dict(snapshot)', '        self._levels = snapshot\n')],
              flawed: true,
              theme: 'state',
              culprit: 'self._levels = snapshot',
              note: 'Half of the fix. `restore` gives the ledger the snapshot\'s own levels, so 5 mugs held after it are still held after a second restore. The docstring says the same snapshot can be restored more than once.',
            },
            {
              id: 'rollback',
              path: 'inventory/ledger.py',
              read: [],
              say: '`restore` needs the same copy. It gave the snapshot\'s own levels to the ledger, so the next hold wrote into the snapshot, and a second restore put back the wrong numbers. The docstring says one snapshot can be restored more than once. Both methods copy each level now.',
              why: 'Copy each level when it is saved and when it is put back.',
              edits: ROLLBACK,
              flawed: false,
              note: 'It fixes the two methods the rollback is made of. No later hold reaches a snapshot, however often it is restored.',
            },
            {
              id: 'rollback-again',
              path: 'inventory/ledger.py',
              read: [],
              say: 'Both copies are needed: without the one in `snapshot` a hold changes the saved numbers, and without the one in `restore` the first hold after a restore does. With both, a snapshot can be restored any number of times, which is what its docstring promises. Same edit.',
              why: 'Copy each level when it is saved and when it is put back.',
              edits: ROLLBACK,
              flawed: false,
              note: 'The same edit as before, and it was right the first time.',
            },
          ],
        },
      ],
      done: 'The Stage 1 tests pass. In `python main.py` no mugs stay held in Newark after O-1042 fails.',
    },
    {
      stage: 2,
      cues: [
        ...times(3, ['stage2_']),
        'releas', 'commit', 'expir', 'expire_due', 'ran out', 'hold runs out', 'timed out', ' laps', 'lapsed hold', 'ship', 'sweep', 'swept',
        'cancelled order', 'order is cancelled', 'order was cancelled', 'cancel an order', 'cancel the order', 'can cancel',
        'lifecycle', 'the helper', 'require_open', 'return_holds', 'reservationexpired', 'reservationclosed',
        'check the clock', 'checks the clock', 'look at the clock', 'looks at the clock',
        'restore the stock', 'restores the stock', 'right warehouse',
      ],
      explain:
        'Stage 2 is how a reservation ends. `release` is for an order that was cancelled, `commit` is for one that shipped, and `expire_due` takes back the holds that ran out. `commit` needs `StockLedger.ship`, which takes held units off the shelf and has the same limits as `unhold`. `_find`, `_require_open` and `_return_holds` are already written for these methods. For each of them the README says which errors it raises, where the stock goes and which status is left.',
      steps: [
        {
          id: 'ship',
          takes: [
            {
              id: 'ship',
              path: 'inventory/ledger.py',
              read: ['inventory/ledger.py'],
              say: '`commit` needs `ship`, so the ledger goes first. When held units leave the building, the promise on them ends and the same number comes off the shelf. `unhold` already does the first half, with the limits `ship` needs, so `ship` calls it and then lowers `on_hand`.',
              why: 'Held units leave the building.',
              edits: SHIP,
              flawed: false,
              note: '`ship` has no check of its own and needs none. `unhold` refuses zero or less, and more than is held, before anything changes. Those are the two cases the README lists.',
            },
            {
              id: 'ship-again',
              path: 'inventory/ledger.py',
              read: [],
              say: '`ship` has no check of its own because `unhold` makes it: zero or less raises `InvalidQuantity`, and so does more than is held there. Those are the two cases the README lists. It raises before any number moves, so a refused shipment changes nothing. Same edit.',
              why: 'Held units leave the building.',
              edits: SHIP,
              flawed: false,
              note: 'The same edit as before, and it was right the first time.',
            },
          ],
        },
        {
          id: 'lifecycle',
          takes: [
            {
              id: 'lifecycle-shared',
              path: 'inventory/reservations.py',
              read: ['inventory/reservations.py', 'inventory/models.py'],
              say: 'Now `release`, `commit` and `expire_due`, built on the helpers that are already there. `release` and `commit` both ask `_require_open` first, so a hold that ran out is caught in there: stock back, status expired, then the error. `expire_due` returns the ids in the order the reservations were made.',
              why: 'The three ways a reservation ends.',
              edits: [...lifecycleEdits(''), { kind: 'swap', text: CLOSED, with: CLOSED + LAPSED }],
              flawed: true,
              theme: 'time',
              culprit: 'if reservation.is_expired(self.clock.now()):',
              note: 'It refuses to release a hold that ran out: a 60 second hold released after 120 seconds raises `ReservationExpired`. The README says it can still be released until `expire_due()` has swept it. Only `commit` refuses it.',
            },
            {
              id: 'lifecycle',
              path: 'inventory/reservations.py',
              read: ['README.md'],
              say: 'Right, a hold that ran out can still be released until `expire_due` has swept it. Only `commit` refuses it, so the check lives in `commit` now and `_require_open` is back to how it was. The stock still goes back before the error, so nothing stays held.',
              why: 'Only commit refuses a hold that ran out.',
              edits: LIFECYCLE,
              flawed: false,
              note: '`commit` gives the stock back and sets the status before it raises, and `release` never looks at the clock.',
            },
            {
              id: 'lifecycle-again',
              path: 'inventory/reservations.py',
              read: [],
              say: 'The README lets a hold that ran out be released until it is swept, so `release` does not look at the clock. `commit` does: stock back, status expired, then `ReservationExpired`. `expire_due` walks the reservations in the order they were made and skips the closed ones. Same edit.',
              why: 'Only commit refuses a hold that ran out.',
              edits: LIFECYCLE,
              flawed: false,
              note: 'The same edit as before, and it was right the first time.',
            },
          ],
        },
      ],
      done: 'The Stage 2 tests pass. A reservation can be released, committed and expired now.',
    },
    {
      stage: 3,
      cues: [
        ...times(3, ['stage3_', 'backorder', 'back order', 'restock', 'freed by', 'release freed']),
        ...times(2, ['released stock', 'released units', 'released mugs', 'released res', 'released earlier', 'someone released']),
        ...times(2, ['stock released', 'units released', 'a release ', 'from a release', 'from a cancel', 'from an expir']),
        ...times(2, ['freed stock', 'free up stock', 'leftover stock', 'delivery', 'partial fill', 'partially fill', 'fills', 'a fill']),
        ...times(2, ['from chicago', 'from dallas']),
        ' owe', 'oldest', 'queue', 'starts over', 'ttl field', 'ttl on the',
        'available there', 'already free', 'is waiting', 'are waiting',
        'that warehouse', 'other warehouse', 'every warehouse', 'unknown warehouse', 'unknownwarehouse',
      ],
      explain:
        'Stage 3 adds a state between reserved and ready to ship. With `backorder=True`, `reserve` may hold part of a line and owe the rest, and `restock` fills what is owed. The status and the new fields go in `models.py`, `BackorderPending` goes in `errors.py`, and the rest is `reservations.py`, where `release`, `commit` and `expire_due` all meet the new status. Once nothing is owed the hold starts over, so a reservation has to keep the `ttl` it was made with. For the part a short line can hold, `plan_allocation` already has the rules. A line with nothing available never gets that far, so a bad quantity or an unknown SKU has to be caught before it.',
      steps: [
        {
          id: 'models',
          takes: [
            {
              id: 'models',
              path: 'inventory/models.py',
              read: ['README.md', 'inventory/models.py'],
              say: 'Stage 3 touches the model first. `Reservation` gets a `backorders` dict with the units it still owes per SKU, and it keeps the `ttl` it was made with. There is a new status next to `ACTIVE`. Both fields have defaults, so the code that makes reservations today keeps working.',
              why: 'The new status, and what a reservation still owes.',
              edits: MODELS,
              flawed: false,
              note: 'The README does not list `ttl` as a field, but point 5 starts the hold over with the `ttl` it was reserved with, so the reservation has to keep it.',
            },
            {
              id: 'models-again',
              path: 'inventory/models.py',
              read: [],
              say: 'The README does not list `ttl` as a field, but point 5 needs it: when nothing is owed anymore, `expires_at` becomes the current time plus the `ttl` it was reserved with. The reservation has to remember that number. The status and the dict are point 3. Same edit.',
              why: 'The new status, and what a reservation still owes.',
              edits: MODELS,
              flawed: false,
              note: 'The same edit as before, and it was right the first time.',
            },
          ],
        },
        {
          id: 'errors',
          takes: [
            {
              id: 'errors',
              path: 'inventory/errors.py',
              read: ['inventory/errors.py'],
              say: 'Then the new error. `commit` will raise `BackorderPending` while a reservation still owes stock. It sits under `InventoryError` like the others, so a caller that catches the base class gets this one too.',
              why: 'One new error, for a reservation that cannot ship yet.',
              edits: ERRORS,
              flawed: false,
              note: 'The name, the file and the base class are the ones from point 8.',
            },
            {
              id: 'errors-again',
              path: 'inventory/errors.py',
              read: [],
              say: 'Point 8 asks for this class by name, in `errors.py`, as a subclass of `InventoryError`. The service imports it in the next edit, so it has to be here first. Same edit.',
              why: 'One new error, for a reservation that cannot ship yet.',
              edits: ERRORS,
              flawed: false,
              note: 'The same edit as before, and it was right the first time.',
            },
          ],
        },
        {
          id: 'reserve',
          takes: [
            {
              id: 'reserve',
              path: 'inventory/reservations.py',
              read: ['inventory/reservations.py', 'inventory/allocation.py'],
              say: 'Now the service: with `backorder=True`, `reserve` checks each line, holds what there is by the rules of `plan_allocation`, and owes the rest. `backorders` lists who is waiting for a SKU. A backordered reservation counts as open, so `release` works on it and clears what it owes. `commit` raises `BackorderPending` before it looks at the clock.',
              why: 'Take orders for stock that is on its way.',
              edits: RESERVE,
              flawed: false,
              note: 'Two lines look odd and are right. A line with nothing available never reaches `plan_allocation`, so it needs its own check. A backordered reservation does not lapse, so `commit` asks about the backorder before the clock.',
            },
            {
              id: 'reserve-again',
              path: 'inventory/reservations.py',
              read: [],
              say: 'I would keep this one. `check_line` looks doubled, but a line with nothing available never reaches `plan_allocation`, and a bad quantity or an unknown SKU still has to raise. `BackorderPending` comes before the expiry check because a backordered reservation does not lapse, which is point 7. Same edit.',
              why: 'Take orders for stock that is on its way.',
              edits: RESERVE,
              flawed: false,
              note: 'The same edit as before, and it was right the first time.',
            },
          ],
        },
        {
          id: 'restock',
          takes: [
            {
              id: 'restock-delivery',
              path: 'inventory/reservations.py',
              read: ['inventory/ledger.py'],
              say: 'Last, `restock`. An unknown warehouse raises, then the units go on the shelf. The delivery is shared out over the waiting reservations, oldest first, until it is used up, and each fill is held and added as its own allocation. A reservation that owes nothing more turns active, and its hold starts over with its own `ttl`.',
              why: 'Put new stock on the shelf and fill what is owed.',
              edits: restockEdits(DELIVERY, ['Allocation'], []),
              flawed: true,
              theme: 'data',
              culprit: 'take = min(owed, left)',
              note: 'It shares out the delivery, not what is available there. With 3 units free after a release and 1 arriving, a reservation that owes 2 gets 1. The README gives it `min(owed, available there)`, which is 2.',
            },
            {
              id: 'restock-anywhere',
              path: 'inventory/reservations.py',
              read: ['inventory/allocation.py'],
              say: 'Fair, stock that was already free counts too, not only what just came in. Each fill is now as large as the ledger can cover, and `plan_allocation` plans it, the same way `reserve` does. The order, the partial fills and the new hold are unchanged.',
              why: 'Count the stock that was already free.',
              edits: restockEdits(ANYWHERE, [], [DELIVERY]),
              flawed: true,
              theme: 'scope',
              culprit: 'take = min(owed, self.ledger.total_available(sku))',
              note: 'It fills from every warehouse. With 9 units free in Chicago, restocking 1 in Newark takes the 3 owed from Chicago. The README says from that warehouse only.',
            },
            {
              id: 'restock',
              path: 'inventory/reservations.py',
              read: [],
              say: 'The README says from that warehouse only. Each reservation now gets the smaller of two numbers: what it owes, and what is available in the restocked warehouse. That counts the delivery and anything that was free there before. The loop stops when nothing is left there.',
              why: 'Fill from the restocked warehouse only.',
              edits: RESTOCK,
              flawed: false,
              note: '`available` in the restocked warehouse covers the delivery and whatever was free there before, and nothing comes from anywhere else.',
            },
            {
              id: 'restock-again',
              path: 'inventory/reservations.py',
              read: [],
              say: 'Point 5 gives each reservation `min(owed, available there)`, and that is what `take` is. A quantity of zero or less is refused by `add_stock` before anything changes. A reservation that still owes another SKU stays backordered. Same edit.',
              why: 'Fill from the restocked warehouse only.',
              edits: RESTOCK,
              flawed: false,
              note: 'The same edit as before, and it was right the first time.',
            },
          ],
        },
      ],
      done: 'The Stage 3 tests pass. A short order holds what there is, and a restock fills what it owes.',
    },
  ],
}
