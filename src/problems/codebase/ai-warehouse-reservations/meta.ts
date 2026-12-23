import { defineCodebase } from '../build'
import { hidden, solution, workspace } from './files.gen'

export const aiWarehouseReservations = defineCodebase({
  slug: 'ai-warehouse-reservations',
  title: 'AI Round: Warehouse Reservations',
  difficulty: 'Advanced',
  budgetMinutes: 60,
  category: 'ai',
  group: 'codebase',
  topics: ['Codebase', 'AI-assisted', 'Bug fix', 'State machines'],
  oopFocus: [
    'Finding an aliasing bug behind a rollback that looks correct',
    'Finishing a lifecycle (release, commit, expire) with the helpers already written for it',
    'Adding a state and a queue that cut across models, ledger and service without breaking the old paths',
  ],
  summary:
    'Three stages in a multi-warehouse inventory service with an assistant you can chat with or hand small tasks as an agent: fix a rollback that leaks held stock, finish the reservation lifecycle, then add backorders filled by restocks.',
  hints: [
    'Stage 1: reserve() takes a snapshot and restores it. Print snapshot[("EWR", "MUG-01")] after a hold. Did the copy copy the levels?',
    'Stage 1: read the snapshot docstring again. A snapshot that can be restored twice means restore() has to copy as well.',
    'Stage 2: _require_open and _return_holds already exist. commit on a lapsed hold gives the stock back before it raises.',
    'Stage 2: expire_due returns ids in the order reservations were made. The reservations dict already iterates in that order, so do not sort.',
    'Stage 3: plan the part you can hold with plan_allocation(take), not a new loop. check_line still rejects bad lines first.',
    'Stage 3: restock fills from its own warehouse only, oldest first, and a reservation that is fully covered gets a fresh expires_at.',
  ],
  editorial: `
<p>The work is spread across four files that lean on each other: the ledger
owns the numbers, the allocator decides where stock comes from, and the
service owns the lifecycle. The assistant is useful in every stage, but only
if it sees the right file. Most of its mistakes on this codebase come from
answering about <code>reservations.py</code> without having read
<code>ledger.py</code> or <code>allocation.py</code>.</p>

<h3>Stage 1: the copy that is not a copy</h3>
<p>Share the failing test and <code>reserve()</code> first. The assistant will
usually propose checking every line before holding anything. That passes the
visible test and fixes nothing: the rollback is still broken for anyone else
who calls it. Ask instead why the rollback does not undo the hold, and share
<code>ledger.py</code>.</p>
<p><code>dict(self._levels)</code> copies the dict, but every value is a
mutable <code>StockLevel</code>, so the snapshot and the ledger share them.
<code>hold</code> changes the shared object and <code>restore</code> puts back
the same, already changed, object. Copying the levels in
<code>snapshot</code> fixes the report. The docstring also promises a
snapshot can be restored more than once, so <code>restore</code> has to copy
too, or the next hold writes into the snapshot. Assistants rarely notice that
second half unless you paste the docstring and ask what it requires.</p>

<h3>Stage 2: use the helpers you were given</h3>
<p>Share <code>reservations.py</code> whole, so the assistant sees
<code>_find</code>, <code>_require_open</code> and
<code>_return_holds</code>. Without them in view it writes its own lookups and
loops, and they drift from the rest of the class. Then check three details
against the README yourself:</p>
<ul>
  <li><code>commit</code> on a lapsed hold returns the stock and marks it
  expired before raising. Raising first leaves units held by a reservation
  nobody can use.</li>
  <li>A hold lapses at <code>expires_at</code> exactly. <code>is_expired</code>
  already says so; reuse it rather than writing <code>&gt;</code>.</li>
  <li><code>expire_due</code> returns ids in creation order. Sorting them
  looks tidy and breaks at <code>R10</code>, which sorts before
  <code>R2</code> as a string.</li>
</ul>

<h3>Stage 3: a new state touches everything</h3>
<p>Backorders add a status, a field on <code>Reservation</code>, a queue,
a new entry point and a new error. Paste the whole Stage 3 section and ask the
assistant for a plan that lists every file it would change before it writes
any code. The plan is where the misses show:</p>
<ul>
  <li>Holding the available part with a hand written loop over warehouses. It
  ignores the one shipment rule and the rank tie break. Call
  <code>plan_allocation</code> with the quantity you can take.</li>
  <li>Filling backorders on <code>restock</code> from every warehouse, or on
  <code>release</code> as well. The spec fills from the restocked warehouse
  only, and only on restock.</li>
  <li>Forgetting that <code>_require_open</code> rejects anything not active,
  so <code>release</code> on a backordered reservation raises
  <code>ReservationClosed</code>.</li>
  <li>Letting <code>expire_due</code> sweep backordered reservations, or not
  restarting the hold when the last backorder fills. The reservation needs its
  <code>ttl</code> to do that, which is one more field on the model.</li>
</ul>
<p>Before you finish, ask the assistant to walk one order through reserve,
restock, a second restock and commit, naming the ledger numbers at each step.
If its walk and your test output disagree, trust the tests and find out why.</p>
`,
  files: workspace,
  solution,
  hidden,
  open: ['README.md', 'inventory/reservations.py'],
})
