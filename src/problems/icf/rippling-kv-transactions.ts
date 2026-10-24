import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './rippling-kv-transactions.leetcode.json'
import referenceJavaScript from './rippling-kv-transactions.reference.js?raw'
import referencePython from './rippling-kv-transactions.reference.py?raw'
import starterJavaScript from './rippling-kv-transactions.starter.js?raw'
import starterPython from './rippling-kv-transactions.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Build an in-memory key-value store, <code>KeyValueStore</code>, in three
levels. Each level adds methods or rules to the same class, so write level 1
in a way the next level can build on.</p>

<p>Keys and values are strings. Keys are case sensitive, and the empty string
is a valid key and a valid value.</p>

<p>Each case is two lines: the operations, then their arguments. The judge
builds the object with the first one and calls the rest in order. The answer
is what each call returned, with <code>null</code> for the constructor and for
a method that returns nothing.</p>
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
<p>Implement the <code>KeyValueStore</code> class:</p>
<ul>
  <li><code>KeyValueStore()</code> creates an empty store.</li>
  <li><code>void set(string key, string value)</code> stores <code>value</code> under <code>key</code>, replacing any value already there.</li>
  <li><code>string get(string key)</code> returns the value stored under <code>key</code>, or <code>null</code> when the key is not in the store (<code>None</code> in Python).</li>
  <li><code>boolean delete(string key)</code> removes <code>key</code> and returns <code>true</code> if it was in the store. If it was not, it changes nothing and returns <code>false</code>.</li>
</ul>
<p>A key set to <code>""</code> exists: <code>get</code> returns <code>""</code>
for it, not <code>null</code>, and <code>delete</code> returns
<code>true</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= key.length, value.length &lt;= 20</code>, printable ASCII.</li>
  <li>At most <code>10<sup>3</sup></code> calls per case.</li>
</ul>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'One transaction',
      goal: 'Changes that can be kept or thrown away together',
      description: 'Group changes so they can be applied or discarded at once.',
      statement: `
<p>Add transactions. A transaction groups changes so that they are kept or
thrown away together.</p>
<ul>
  <li><code>void begin()</code> opens a transaction.</li>
  <li><code>boolean commit()</code> applies every change made in the open transaction to the store, closes the transaction and returns <code>true</code>. With no transaction open it does nothing and returns <code>false</code>.</li>
  <li><code>boolean rollback()</code> throws away every change made in the open transaction, closes it and returns <code>true</code>. With no transaction open it does nothing and returns <code>false</code>.</li>
</ul>
<p>While a transaction is open:</p>
<ul>
  <li><code>set</code> and <code>delete</code> change only the transaction. The store is untouched until <code>commit</code>.</li>
  <li><code>get</code> sees the transaction's own writes and deletes first. A key the transaction has not touched is read from the store.</li>
  <li><code>delete</code> returns <code>true</code> when <code>get</code> would have returned a value just before it. Deleting a key the store has returns <code>true</code> the first time and <code>false</code> the second time, and after a <code>commit</code> the key is gone from the store.</li>
</ul>
<p>With no transaction open, <code>set</code> and <code>delete</code> change the
store at once, as in level 1. In this level a case never calls
<code>begin</code> while a transaction is already open.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>At most one transaction is open at any time.</li>
  <li>At most <code>10<sup>3</sup></code> calls per case.</li>
</ul>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'Nested transactions',
      goal: 'A transaction inside a transaction, with deletes that stay deleted',
      description: 'Let transactions nest, each one committing into its parent.',
      statement: `
<p>Transactions now nest. Calling <code>begin</code> while a transaction is
open opens a child transaction inside it, and children can have children of
their own.</p>
<ul>
  <li><code>get</code> reads from the innermost open transaction outwards. The innermost transaction that set or deleted the key decides the answer, and the store decides only when no open transaction touched the key.</li>
  <li><code>set</code> and <code>delete</code> change only the innermost open transaction.</li>
  <li><code>commit</code> closes the innermost transaction and merges its changes into its parent. Only committing the outermost transaction writes to the store. A change merged into a parent is still thrown away if the parent is rolled back later.</li>
  <li><code>rollback</code> closes the innermost transaction only and throws away its changes. The transactions around it keep theirs.</li>
  <li>A <code>delete</code> inside a transaction hides the key even when a parent transaction or the store has it, and the key stays hidden after that transaction is committed into its parent.</li>
  <li><code>commit</code> and <code>rollback</code> still return <code>false</code> when no transaction is open.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>At most 10 transactions are open at once.</li>
  <li>At most <code>10<sup>3</sup></code> calls per case.</li>
</ul>
<p><strong>Follow-up:</strong> the senior version of this round asks what
changes when several threads call the store at once, each with its own
transactions. Talk it through: where a lock goes, what one thread may see of
another's open transaction, and how a <code>commit</code> detects that someone
else changed a key it read.</p>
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
  loadTests: () =>
    import('./rippling-kv-transactions.tests.json').then((module) => module.default as TestCase[]),
}
