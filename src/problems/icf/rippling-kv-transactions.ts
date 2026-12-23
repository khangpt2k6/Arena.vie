import type { LeetCodeSpec, Problem } from '../types'
import { testsFrom } from '../tests'
import { leetcodeRunners } from '../leetcode'
import spec from './rippling-kv-transactions.leetcode.json'
import referenceJavaScript from './rippling-kv-transactions.reference.js?raw'
import referencePython from './rippling-kv-transactions.reference.py?raw'
import starterJavaScript from './rippling-kv-transactions.starter.js?raw'
import starterPython from './rippling-kv-transactions.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<h3>Your task</h3>
<p>Build <code>KeyValueStore</code>, then add transactions so a group of writes can be kept or discarded together. The last level lets transactions nest.</p>
<h3>Data</h3>
<ul>
<li>Keys and values are case-sensitive strings. Empty strings are valid keys and values, so an empty value must be distinguishable from a missing key.</li>
<li>Start with an empty store and keep it across operations. Example outputs use null for Python None and for methods that return nothing.</li>
</ul>
<p>Each level builds on the earlier levels. Implement the public methods shown in the starter; helper classes and internal structure are your choice.</p>
`

const source = `
<p>Rippling's best known phone screen, reported again and again on LeetCode
Discuss. In an April 2024 report the interviewer said at the start that the
code had to run or it would be a reject, and the candidate was expected to run
it on a few test cases. A SWE II candidate (US, one year of experience) wrote
it up in June 2024 as a strong hire: two parts were the bar for SWE II, and
the third part, nested transactions plus multithreaded access, was expected
from senior candidates. An L6 candidate got it as an onsite coding round in
January 2025 and ran out of time before the nested part.</p>
<p>Reported for SWE II, SDE-2 and senior loops. It has not been confirmed for
US intern loops. The reports agree on what is graded: code that runs, and a
level 1 built so the later parts fit without a rewrite.</p>
<p>Tesla asks the same shape: the
<a href="https://www.1point3acres.com/interview/problems/company/tesla" target="_blank" rel="noreferrer">1point3acres Tesla bank</a>
lists a key-value store with nested transactions that can be undone, from two
phone screens, June 2025 and April 2026, for SWE and MLE roles.</p>
`

export const ripplingKvTransactions: Problem = {
  slug: 'rippling-kv-transactions',
  title: 'Key-Value Store with Transactions',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['rippling', 'tesla'],
  category: 'icf',
  group: 'simulation',
  topics: ['Hash map', 'Stack', 'Design', 'Transactions'],
  oopFocus: [
    'Pick a level 1 data structure that the next part can extend instead of replace',
    'Tell a missing key apart from a key set to an empty string',
    'Route every write through one helper so later rules plug in at one place',
  ],
  summary:
    'Build get, set and delete, then add transactions that can be kept or thrown away, then let them nest with deletes that stay deleted.',
  source,
  description,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Get, set, delete',
      goal: 'A working store with exact return values',
      description: 'Store, read and delete string values.',
      statement: `
<h3>Your task</h3>
<p>Implement the basic key-value operations.</p>
<h3>Methods</h3>
<ul>
<li><code>set(key, value)</code>: create or replace the value. Return <code>None</code>.</li>
<li><code>get(key)</code>: return the stored string, or <code>None</code> for a missing key.</li>
<li><code>delete(key)</code>: remove the key and return <code>True</code> if it existed, otherwise <code>False</code>. A key holding <code>""</code> still exists.</li>
</ul>
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= key.length, value.length &lt;= 20</code>, printable ASCII.</li>
  <li>At most <code>10<sup>3</sup></code> calls per case.</li>
</ul>
<!-- examples -->
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'One transaction',
      goal: 'Changes that can be kept or thrown away together',
      description: 'Group changes so they can be applied or discarded at once.',
      statement: `
<h3>Your task</h3>
<p>Add one transaction at a time. Its changes are visible inside the transaction before they reach the main store.</p>
<h3>Transaction methods</h3>
<ul>
<li><code>begin()</code>: open a transaction and return <code>None</code>. At this level, begin is called only when none is open.</li>
<li><code>commit()</code>: apply its writes and deletes to the main store, close it, and return <code>True</code>.</li>
<li><code>rollback()</code>: discard its writes and deletes, close it, and return <code>True</code>.</li>
<li>Commit and rollback return <code>False</code> if no transaction is open.</li>
</ul>
<h3>Reads and writes inside a transaction</h3>
<ul>
<li>Set and delete affect only the transaction. Get sees its changes first and reads untouched keys from the main store.</li>
<li>Delete returns whether the key was visible just before the call. A transactional delete hides a main-store key, so deleting it again returns False.</li>
<li>Without an open transaction, the level 1 operations change the main store immediately.</li>
</ul>
<p><strong>Constraints:</strong></p>
<ul>
  <li>At most one transaction is open at any time.</li>
  <li>At most <code>10<sup>3</sup></code> calls per case.</li>
</ul>
<!-- examples -->
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'Nested transactions',
      goal: 'A transaction inside a transaction, with deletes that stay deleted',
      description: 'Let transactions nest, each one committing into its parent.',
      statement: `
<h3>Your task</h3>
<p>Allow begin to open a child inside the current transaction. Keep the same methods.</p>
<h3>Nested transaction rules</h3>
<ul>
<li>Set and delete affect only the innermost transaction. Get searches from the innermost transaction out through its parents, then the main store. The first write or delete found decides the result.</li>
<li>Commit merges the innermost transaction into its parent and closes it. Only committing the outermost transaction changes the main store.</li>
<li>Rollback discards only the innermost transaction. A parent rollback also discards changes previously committed by its children.</li>
<li>A delete must keep hiding a parent's value after child commit. Commit and rollback still return False when no transaction exists. There are at most 10 open transactions.</li>
</ul>
<p><strong>Constraints:</strong></p>
<ul>
  <li>At most 10 transactions are open at once.</li>
  <li>At most <code>10<sup>3</sup></code> calls per case.</li>
</ul>
<!-- examples -->
`,
    },
  ],
  hints: [
    'Level 1 is a dict (or a Map). The return values are the whole test: get on a missing key is null, delete on a missing key is false, and a key set to "" still exists.',
    'For a transaction, keep a second dict that holds only what the transaction changed. get checks it first and falls back to the store.',
    'A delete inside a transaction cannot just remove the key from that dict: then get falls through to the store and the key comes back. Store a sentinel that means "deleted here", and make commit remove the key from the store when it meets one.',
    'Nesting is a stack of those dicts, innermost last. get walks the stack from the top, set and delete write to the top.',
    'commit pops the top dict and copies its entries, sentinels included, into the dict below it. Only when the stack is then empty do the entries go to the store. rollback just pops.',
    'Write every change through one helper that picks the top dict or the store. Then set and delete never need to know whether a transaction is open.',
  ],
  editorial: `
<p>The reports agree that this round is easy to start and easy to fail. The
store itself is ten lines. What gets graded is whether part 1 was written so
that transactions fit without a rewrite, whether a delete inside a transaction
stays deleted, and whether the code runs. Rippling interviewers ask you to run
it, so test as you go.</p>

<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What does get return for a missing key?</strong> <code>null</code>. Ask, because some versions say an empty string, and that clashes with a key whose value is <code>""</code>.</li>
  <li><strong>What does delete return?</strong> Whether the key existed. A second delete returns <code>false</code>.</li>
  <li><strong>What do commit and rollback do with nothing open?</strong> Return <code>false</code> here. Some interviewers want an error instead. Either is fine if you ask.</li>
  <li><strong>Can transactions nest?</strong> Ask early even if part 2 does not need it. It decides between one change map and a stack of them, and the stack costs nothing extra.</li>
  <li><strong>Are values only strings?</strong> Yes. That matters for the sentinel: it must be something no value can be.</li>
</ul>

<h3>Level 1</h3>
<p>A dict. The traps are all in the return values: <code>dict.get</code>
already returns <code>None</code>, <code>delete</code> needs <code>key in
data</code> before it removes anything, and <code>if not
self.get(key)</code> treats a stored <code>""</code> as missing. Compare with
<code>is None</code>.</p>
<p>Route <code>set</code> and <code>delete</code> through one private write
helper now, even though level 1 does not need it. That helper is where level 2
plugs in.</p>

<h3>Level 2: a change map with a tombstone</h3>
<pre><code>_DELETED = object()   # "deleted in this transaction"

def get(self, key):
    for changes in reversed(self._open):
        if key in changes:
            found = changes[key]
            return None if found is _DELETED else found
    return self._data.get(key)

def delete(self, key):
    if self.get(key) is None:
        return False
    self._write(key, _DELETED)
    return True

def _write(self, key, value):
    if self._open:
        self._open[-1][key] = value
    else:
        self._apply({key: value})</code></pre>
<p>The open transaction holds only the keys it changed. A missing entry means
"not touched here, read the store", so a delete has to write something rather
than remove something. That something is a tombstone: a sentinel object that
no string can equal. <code>commit</code> applies the changes, storing values and
removing keys that carry a tombstone. <code>rollback</code> drops the map.</p>
<p>Written with a list from the start, level 3 is already done. With a single
<code>self._txn</code> that is <code>None</code> or a dict it is a small rewrite.</p>

<h3>The other way: copy on begin</h3>
<p><code>begin</code> pushes a full copy of the store, writes go straight to the
store, <code>rollback</code> restores the copy and <code>commit</code> discards
it. It is shorter, handles deletes for free and nests the same way. The cost is
O(n) time and memory per <code>begin</code> for a store of n keys, against
O(changes) for the change map. Mention both and say which you are writing.
Interviewers accept either for part 2 and usually ask about the cost.</p>

<h3>Level 3</h3>
<p>The stack of change maps covers it. <code>get</code> walks from the
innermost map out and stops at the first one that has the key, value or
tombstone. <code>commit</code> pops the top map and merges it into the next
one down, or applies it to the store when it was the outermost. The merge
copies tombstones as they are, so a key deleted in a child stays deleted in the
parent even if the store still has it. Rolling back that parent later throws
away the child's work too, which is right: it was never in the store.</p>
<pre><code>def commit(self):
    if not self._open:
        return False
    changes = self._open.pop()
    if self._open:
        self._open[-1].update(changes)
    else:
        self._apply(changes)
    return True</code></pre>
<p>Complexity: <code>set</code>, <code>begin</code> and <code>rollback</code>
are O(1). <code>get</code> and <code>delete</code> are O(d) for d open
transactions. <code>commit</code> is O(k) for the k keys the innermost
transaction changed. Copy on begin makes <code>get</code> O(1) and
<code>begin</code> O(n).</p>

<h3>Common traps</h3>
<ul>
  <li>Deleting the key from the transaction's map instead of writing a tombstone. The key reappears from the store and the delete never reaches it on commit.</li>
  <li>Merging a child into its parent with a loop that skips tombstones, or applies them by removing the key from the parent. The parent then reads the store's old value.</li>
  <li>Committing a child straight to the store. A later rollback of the parent cannot undo it.</li>
  <li><code>delete</code> checking only the innermost map, so deleting a key that lives in the store returns <code>false</code> inside a transaction.</li>
  <li>Using <code>None</code> or <code>""</code> as the tombstone. A sentinel must be something no caller can store.</li>
</ul>

<h3>Follow-ups interviewers push</h3>
<ul>
  <li><strong>Multithreading.</strong> The simplest correct answer is one lock around every method, with each thread's transactions kept per thread (a map from thread id to its stack, or a transaction object handed back by <code>begin</code>). Then discuss isolation: one thread must not see another's uncommitted changes, which the per thread stacks give for free. For commits, optimistic concurrency fits well: keep a version number per key, record the versions a transaction read, and at commit reject it if any of them moved. Pessimistic locking per key is the alternative, with deadlocks to talk about.</li>
  <li><strong>Count of values.</strong> The Bloomberg version adds <code>count(value)</code>, the number of keys holding it. Keep a value to count map and update it on every write, including the ones a rollback undoes.</li>
  <li><strong>Durability.</strong> How would this survive a crash? An append-only log of committed changes, replayed at start, then snapshots to keep replay short. Senior candidates are pointed at Designing Data-Intensive Applications, chapters 3 and 7.</li>
  <li><strong>Memory.</strong> Copy on begin with a large store is the classic answer to push back on. Persistent maps (structural sharing) make the copy O(log n).</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: testsFrom('rippling-kv-transactions'),
}
