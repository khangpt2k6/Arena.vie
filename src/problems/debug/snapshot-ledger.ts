import type { Problem, TestCase } from '../types'
import referencePython from './snapshot-ledger.reference.py?raw'
import runnerPython from './snapshot-ledger.runner.py?raw'
import starterPython from './snapshot-ledger.starter.py?raw'

const description = `
<p>This editor already holds a complete transaction ledger. It runs, and it is
wrong.</p>

<p>Three bugs are planted in it. Some of the tests pass right now and have to keep
passing, which is the part that makes this harder than writing the class from
scratch: the fix must not break what already works.</p>

<h3>What the ledger is supposed to do</h3>
<pre><code>post(label, amount) -&gt; the new balance. amount may be negative.
balance()           -&gt; the balance now.
entries()           -&gt; the labels held, oldest first.
snapshot(name)      -&gt; freeze the state under a name, return how many entries were frozen.
restore(name)       -&gt; roll back to that snapshot, return the balance now.
                       An unknown name changes nothing.
undo_last()         -&gt; drop the most recent entry, True, or False when empty.
names()             -&gt; every snapshot name, in the order first taken.</code></pre>

<h3>Also name them</h3>
<p>Fixing the code is half of it. Fill in the <code>BUGS</code> list at the top of
the file, one entry per bug, as a tuple of the method name and one line on the
root cause. Methods are written <code>Class.method</code>. The
<code>Declare</code> test reads that list back, and the names are judged.</p>

<pre><code>BUGS = [
    ('Ledger.restore', 'one line on why this was wrong'),
]</code></pre>

<p class="note">The reasons are never compared against anything. They are there
because naming a bug is the thing a debugging round is actually asking for.</p>

<h3>One bug hides another</h3>
<p>These three do not fail independently. Fixing one can leave a test just as red
as it was, because a second bug was masking it. Reproduce, change one thing, and
re-read the failure rather than stacking guesses.</p>

<h3>A hint about where to look</h3>
<p>When two accessors disagree about the same object, one of them is reading
state the other one forgot to update. Ask <code>entries()</code> and
<code>balance()</code> the same question and see whether they agree.</p>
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
