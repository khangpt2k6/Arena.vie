import type { Problem, TestCase } from '../types'
import referencePython from './snapshot-ledger.reference.py?raw'
import runnerPython from './snapshot-ledger.runner.py?raw'
import starterPython from './snapshot-ledger.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>The editor holds a complete transaction ledger with named snapshots. It runs,
but it has three bugs. Fix all three and name them in the <code>BUGS</code>
list.</p>

<p>The ledger has the following class:</p>

<pre><code>class Ledger:
    def __init__(self)
    def post(self, label, amount) -&gt; int
    def balance(self) -&gt; int
    def entries(self) -&gt; list[str]
    def snapshot(self, name) -&gt; int
    def restore(self, name) -&gt; int
    def undo_last(self) -&gt; bool
    def names(self) -&gt; list[str]</code></pre>

<p>The file also defines <code>Entry</code> and <code>Snapshot</code>, which
<code>Ledger</code> uses. A <code>BUGS</code> entry can name a method of any class
in the file.</p>

<h3>Ledger state</h3>
<p>The ledger holds a list of entries, oldest first, and a balance. Each entry has
a label and an amount. The balance is always the sum of the amounts of the
entries held.</p>
<p>A snapshot is a saved copy of the entries and the balance, stored under a
name.</p>

<h3>Ledger.post(label, amount)</h3>
<p>Append an entry and return the new balance. <code>amount</code> can be
negative.</p>

<h3>Ledger.balance(), Ledger.entries()</h3>
<ul>
  <li><code>balance()</code> returns the current balance.</li>
  <li><code>entries()</code> returns the labels of the entries held, oldest first.</li>
</ul>

<h3>Ledger.snapshot(name)</h3>
<p>Save the current entries and balance under <code>name</code>. Return the number
of entries saved.</p>
<p>Requirements:</p>
<ul>
  <li>Later changes to the ledger do not change a saved snapshot.</li>
  <li>A snapshot under a name that is already taken replaces the saved state. The name keeps its place in <code>names()</code>.</li>
</ul>

<h3>Ledger.restore(name)</h3>
<p>Set the entries and the balance back to the snapshot saved under
<code>name</code>. Return the balance after the restore.</p>
<p>Requirements:</p>
<ul>
  <li>If no snapshot has that name, change nothing and return the current balance.</li>
  <li>The snapshot stays saved and can be restored again.</li>
</ul>

<h3>Ledger.undo_last()</h3>
<p>Remove the most recent entry. Return whether an entry was removed.</p>
<p>Requirements:</p>
<ul>
  <li>If the ledger has entries, remove the most recent one, subtract its amount from the balance and return <code>True</code>.</li>
  <li>If the ledger has no entries, change nothing and return <code>False</code>.</li>
</ul>

<h3>Ledger.names()</h3>
<p>Return every snapshot name, in the order each name was first used.</p>

<h3>BUGS list</h3>
<p>Fill in the <code>BUGS</code> list at the top of the file, one entry per bug.
Each entry is a tuple of the method name and one line on the root cause. Methods
are written <code>Class.method</code>.</p>

<pre><code>BUGS = [
    ('Ledger.restore', 'one line on why this was wrong'),
]</code></pre>

<p>The <code>Declare</code> test prints <code>bug &lt;name&gt;</code> for each entry,
sorted by name. The names are judged. The reasons are not compared.</p>

<h3>Constraints</h3>
<ul>
  <li><code>label</code> and <code>name</code> are strings with no spaces.</li>
  <li><code>amount</code> is an int.</li>
</ul>

<h3>Important</h3>
<p>The tests check the value returned by every call.</p>
<p>Some tests already pass on the starter. They must still pass after the fix.</p>
<p>Some failing tests are caused by two bugs at once. Fixing one of those bugs
leaves such a test failing until the other one is fixed too.</p>
<p>Change only the methods that hold a bug. A rewrite of the classes is reported
as a rewrite, not a fix.</p>

<h3>Example</h3>
<pre><code>ledger = Ledger()
ledger.post("rent", -500)   # -500
ledger.post("pay", 900)     # 400
ledger.balance()            # 400
ledger.entries()            # ["rent", "pay"]
ledger.snapshot("start")    # 2
ledger.restore("start")     # 400
ledger.balance()            # 400
ledger.undo_last()          # True
ledger.entries()            # ["rent"]
ledger.names()              # ["start"]</code></pre>
`

export const debugSnapshotLedger: Problem = {
  slug: 'debug-snapshot-ledger',
  title: 'Debug: Snapshot Ledger',
  difficulty: 'Medium',
  budgetMinutes: 30,
  category: 'debug',
  group: 'debugging',
  topics: ['Debugging', 'Aliasing', 'Caching'],
  oopFocus: [
    'Telling a symptom apart from its root cause',
    'Spotting a shared mutable object behind two names',
    'Noticing that a cache and the thing it caches have drifted apart',
  ],
  summary: 'A ledger with snapshots, three bugs, and two of them on the same path.',
  description,
  levels: [],
  hints: [
    'Start with the tests that already pass. Every one of them restores a snapshot that is still identical to the ledger, or never snapshots at all.',
    'Take a snapshot, post one more entry, and ask the snapshot what it holds. Does freezing something actually freeze it?',
    'A ledger has two pieces of state, and restore puts back a list. Count how many pieces it puts back.',
    'Run the empty ledger through undo_last and read what it claims. Then read which exceptions it is willing to swallow.',
    'If fixing the snapshot changed nothing, that is information, not failure. Something downstream is wrong in the same way for a different reason.',
  ],
  editorial: `
<p>Three bugs, one per layer of the design.</p>

<h3>Ledger.snapshot</h3>
<p>It stored <code>self._entries</code> itself instead of a copy of it, so the
snapshot and the ledger were the same list object. Freezing a thing by keeping a
reference to it does not freeze anything. Nothing breaks at the moment the
snapshot is taken, which is why every test that restores immediately stays green.
It breaks the first time something is posted afterwards, because the post lands
in the snapshot too.</p>

<h3>Ledger.restore</h3>
<p>A ledger holds two pieces of state and <code>restore</code> put back one.
<code>entries()</code> answered correctly and <code>balance()</code> went on
reporting the balance from before the restore. Two accessors disagreeing about
the same object is the strongest single tell in this problem, and it is worth
practising noticing it: the cache is the thing that drifted, not the data.</p>

<h3>Ledger.undo_last</h3>
<p>The swallowed exception. It caught <code>AttributeError</code> alongside
<code>IndexError</code> and returned <code>True</code> from both, so an empty
ledger claimed to have undone something and a genuine bug in
<code>Entry.amount</code> would have been reported as success. An
<code>except</code> clause that is wider than the failure it is there to handle
is how a real error gets buried for a year.</p>

<h3>Why fixing the snapshot changed nothing</h3>
<p>The restore bug masks the aliasing bug. Any test that snapshots, posts,
restores, then checks the balance is red because of the stale cache no matter
what the snapshot holds. Fix the aliasing alone and that test is exactly as red
as it was, which reads as though the fix was wrong. It was not: it was masked.
This is the whole argument for changing one thing at a time and re-reading the
failure instead of stacking a second guess on top of the first.</p>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./snapshot-ledger.tests.json').then((module) => module.default as TestCase[]),
}
