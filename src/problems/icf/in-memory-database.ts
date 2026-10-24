import type { Problem, TestCase } from '../types'
import referencePython from './in-memory-database.reference.py?raw'
import runnerPython from './in-memory-database.runner.py?raw'
import starterPython from './in-memory-database.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Build an in-memory key-value store on one class, <code>Database</code>. Each
key holds a set of named fields, and each field holds one string value. The
requirements come in four levels. Each level adds methods and rules to the
same class.</p>

<p>Implement the following class:</p>

<pre><code>class Database:
    def __init__(self)</code></pre>

<p>Each level lists the methods it adds.</p>

<p class="note">The whole solution is short, so all four levels count as
core.</p>

<h3>Records</h3>
<ul>
  <li>A key holds any number of fields. A field name is unique within its key.</li>
  <li>The same field name on two different keys is two separate fields.</li>
  <li>Keys, field names and values are strings. A value that looks like a number is still a string: <code>"00042"</code> stays <code>"00042"</code>.</li>
</ul>

<h3>Timestamps</h3>
<p>Every method takes <code>timestamp</code> as its first argument. It is the
time of the call in whole seconds.</p>
<p>Timestamps never decrease from one call to the next. Two calls can share
the same timestamp.</p>

<h3>Return values</h3>
<p>No method raises an exception. A method that cannot do what was asked
returns the failure value named in its own section.</p>

<h3>Constraints</h3>
<ul>
  <li><code>timestamp</code> is an <code>int</code>.</li>
  <li>Keys, field names and values are non-empty strings without spaces.</li>
</ul>
`

const source = `
<p>This follows the four level format of the 90 minute CodeSignal assessment,
where clearing levels 1 and 2 plus part of level 3 is a typical pass.</p>
<p>ZipRecruiter gives a close version as its intern OA. A
<a href="https://www.1point3acres.com/interview/thread/1162959" target="_blank" rel="noreferrer">1point3acres report</a>
from 28 January 2026 describes the Software Engineer Intern online
assessment as a four stage key-value database, and PracHub lists
<a href="https://prachub.com/interview-questions/implement-an-in-memory-storage-with-ttl-and-scans" target="_blank" rel="noreferrer">an in-memory storage with TTL and scans</a>
as a ZipRecruiter OA question from February 2026: a key to field to value
store with TTL, lexicographic and prefix scans, and reads at a past
timestamp. The first three levels here match; ZipRecruiter's fourth level
asks for historical reads instead of the level 4 here.</p>
<p>PracHub lists a Persona Software Engineer
<a href="https://prachub.com/coding-questions/implement-a-versioned-key-value-file-store" target="_blank" rel="noreferrer">online assessment question</a>
from April 2026 in this shape: an in-memory store built up in levels, with
set, get and delete, full and prefix scans, reads at a timestamp, and
keys set with a TTL that must not come back once they expire. No level is
given.</p>
<p>Meta's CodeSignal OA also uses an in-memory database with TTL and
versioned reads: 2 full time reports on the
<a href="https://www.1point3acres.com/interview/problems/company/meta" target="_blank" rel="noreferrer">1point3acres Meta question bank</a>,
May to September 2026.</p>
`

export const inMemoryDatabase: Problem = {
  slug: 'in-memory-database',
  title: 'In Memory Database',
  difficulty: 'Medium',
  companies: ['hubspot', 'ziprecruiter', 'persona', 'meta'],
  budgetMinutes: 45,
  category: 'icf',
  group: 'simulation',
  topics: ['Simulation', 'Expiry', 'Snapshots'],
  oopFocus: [
    'Model a value as an object once it grows a second attribute',
    'Filter expired data in one place instead of at every call site',
    'Snapshot relative state so it can be replayed at a new time',
  ],
  summary:
    'A four level key-value store: fields on a key, ordered scans, per field expiry, then backup and restore with lifespans that survive the trip.',
  description,
  source,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Fields on a key',
      goal: 'Set, get, delete',
      description: 'The storage layer every later level builds on.',
      statement: `
<h3>Objective</h3>
<p>Set, read and delete fields on a key.</p>

<p>This level adds:</p>

<pre><code>class Database:
    def set(self, timestamp: int, key: str, field: str, value: str) -&gt; None
    def get(self, timestamp: int, key: str, field: str) -&gt; str | None
    def delete(self, timestamp: int, key: str, field: str) -&gt; bool</code></pre>

<p>At this level <code>timestamp</code> does not change any result.</p>

<h3>Database.set(timestamp, key, field, value)</h3>
<p>Store <code>value</code> in the field and return <code>None</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Create the key if it does not exist.</li>
  <li>If the field already exists, replace its value.</li>
</ul>

<h3>Database.get(timestamp, key, field)</h3>
<p>Return the value of the field.</p>
<p>Requirements:</p>
<ul>
  <li>Return <code>None</code> if the key does not exist.</li>
  <li>Return <code>None</code> if the key has no such field.</li>
</ul>

<h3>Database.delete(timestamp, key, field)</h3>
<p>Remove the field and return <code>True</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Return <code>False</code> if the key does not exist.</li>
  <li>Return <code>False</code> if the key has no such field.</li>
</ul>

<h3>Important</h3>
<p>The tests check the return value of every <code>get</code> and
<code>delete</code>.</p>
<p>A failed <code>delete</code> returns <code>False</code>, not
<code>None</code>. A second <code>delete</code> of the same field returns
<code>False</code>.</p>

<h3>Example</h3>
<pre><code>db = Database()

db.set(1, "k", "a", "1")    # None
db.set(2, "k", "b", "2")    # None
db.get(3, "k", "a")         # "1"
db.get(3, "k", "b")         # "2"
db.delete(4, "k", "b")      # True</code></pre>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'Ordered scans',
      goal: 'Read a whole key back',
      description: 'Two read methods with one ordering rule.',
      statement: `
<h3>Objective</h3>
<p>Read all the fields of a key, in order.</p>

<p>This level adds:</p>

<pre><code>class Database:
    def scan(self, timestamp: int, key: str) -&gt; list[str]
    def scan_by_prefix(self, timestamp: int, key: str, prefix: str) -&gt; list[str]</code></pre>

<p>At this level <code>timestamp</code> does not change any result.</p>

<h3>Ordering</h3>
<p>Both methods sort fields by name in ascending string order. Names are
compared as text, not as numbers, so <code>"f1"</code>, <code>"f10"</code> and
<code>"f2"</code> come in exactly that order.</p>

<h3>Database.scan(timestamp, key)</h3>
<p>Return one entry for every field of the key.</p>
<p>Requirements:</p>
<ul>
  <li>Each entry is the string <code>f"{field}({value})"</code>, for example <code>"name(alice)"</code>.</li>
  <li>If the key does not exist or has no fields, return <code>[]</code>.</li>
</ul>

<h3>Database.scan_by_prefix(timestamp, key, prefix)</h3>
<p>Return the same entries as <code>scan</code>, keeping only fields whose name
starts with <code>prefix</code>.</p>
<p>Requirements:</p>
<ul>
  <li>A field whose name equals <code>prefix</code> is included.</li>
  <li>If no field matches, return <code>[]</code>.</li>
</ul>

<h3>Important</h3>
<p>The tests check every return value, including the order of the list.</p>
<p>A key whose fields have all been deleted returns <code>[]</code>, the same
as a key that was never written.</p>

<h3>Example</h3>
<pre><code>db = Database()

db.set(1, "k", "zeta", "3")        # None
db.set(1, "k", "alpha", "1")       # None
db.set(1, "k", "mid", "2")         # None
db.scan(2, "k")                    # ["alpha(1)", "mid(2)", "zeta(3)"]
db.scan_by_prefix(2, "k", "al")    # ["alpha(1)"]</code></pre>
`,
    },
    {
      level: 3,
      minutes: 10,
      title: 'Expiring fields',
      goal: 'Data that removes itself',
      description: 'A lifespan per field, and every read has to respect it.',
      statement: `
<h3>Objective</h3>
<p>Store fields that expire after a given number of seconds.</p>

<p>This level adds:</p>

<pre><code>class Database:
    def set_with_ttl(self, timestamp: int, key: str, field: str, value: str, ttl: int) -&gt; None</code></pre>

<h3>Expiry</h3>
<ul>
  <li>A field written with <code>set_with_ttl</code> at time <code>t</code> expires at <code>t + ttl</code>. It is alive at times before <code>t + ttl</code> and gone at <code>t + ttl</code> and after.</li>
  <li>A field written with <code>set</code> never expires.</li>
  <li>Whether a field is alive is decided from the <code>timestamp</code> of each call. Nothing is removed in the background.</li>
  <li>An expired field is invisible to every method: <code>get</code> returns <code>None</code>, <code>delete</code> returns <code>False</code>, and <code>scan</code> and <code>scan_by_prefix</code> leave it out.</li>
</ul>

<h3>Database.set_with_ttl(timestamp, key, field, value, ttl)</h3>
<p>Store <code>value</code> in the field with an expiry of
<code>timestamp + ttl</code>, and return <code>None</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Create the key if it does not exist.</li>
  <li>If the field already exists, replace its value and its expiry. The new expiry counts from this call's <code>timestamp</code>.</li>
  <li>A later <code>set</code> on the same field replaces the value and removes the expiry.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>ttl</code> is an <code>int</code> of at least <code>1</code>.</li>
</ul>

<h3>Important</h3>
<p>The tests check every return value.</p>
<p>A field is already gone at exactly <code>t + ttl</code>. Treating that
second as alive fails the test.</p>

<h3>Example</h3>
<pre><code>db = Database()

db.set_with_ttl(1, "k", "a", "v", 10)    # None
db.get(5, "k", "a")                      # "v"
db.get(11, "k", "a")                     # None
db.get(20, "k", "a")                     # None</code></pre>
<p>The field expires at <code>1 + 10 = 11</code>.</p>
`,
    },
    {
      level: 4,
      minutes: 15,
      title: 'Backup and restore',
      goal: 'Snapshots that survive time travel',
      description: 'Save the whole store and replay it later.',
      statement: `
<h3>Objective</h3>
<p>Save the whole database and restore it later.</p>

<p>This level adds:</p>

<pre><code>class Database:
    def backup(self, timestamp: int) -&gt; int
    def restore(self, timestamp: int, time_to_restore: int) -&gt; int</code></pre>

<h3>Database.backup(timestamp)</h3>
<p>Save a snapshot of the database and return the number of keys saved.</p>
<p>Requirements:</p>
<ul>
  <li>Save only the fields that are alive at <code>timestamp</code>.</li>
  <li>Save only the keys that have at least one alive field.</li>
  <li>For each saved field, record its value and how many seconds it has left (its expiry minus <code>timestamp</code>). A field without an expiry is saved without one.</li>
  <li>Every call saves a new snapshot, tagged with <code>timestamp</code>. Earlier snapshots are kept.</li>
</ul>

<h3>Database.restore(timestamp, time_to_restore)</h3>
<p>Replace the database with a saved snapshot and return the number of keys in
it.</p>
<p>Requirements:</p>
<ul>
  <li>Use the latest snapshot whose tag is at or before <code>time_to_restore</code>. If several snapshots share that tag, use the one saved last.</li>
  <li>If there is no such snapshot, return <code>0</code> and change nothing.</li>
  <li>Remove every key and field, then load the snapshot. Keys and fields written after the snapshot are gone.</li>
  <li>A field saved with <code>r</code> seconds left expires at <code>timestamp + r</code>, counted from this call's <code>timestamp</code>.</li>
  <li>A field saved without an expiry has no expiry.</li>
  <li>The snapshots are kept after a restore.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>time_to_restore</code> is never later than <code>timestamp</code>.</li>
</ul>

<h3>Important</h3>
<p>The tests check every return value.</p>
<p>A snapshot stores the time each field had left, not the time it was going
to expire. Restoring the old expiry time makes a field expire too early.</p>

<h3>Example</h3>
<pre><code>db = Database()

db.set(1, "k", "a", "1")    # None
db.set(1, "k", "b", "2")    # None
db.backup(2)                # 1
db.set(3, "k", "c", "3")    # None
db.scan(4, "k")             # ["a(1)", "b(2)", "c(3)"]
db.restore(5, 2)            # 1
db.scan(5, "k")             # ["a(1)", "b(2)"]</code></pre>
`,
    },
  ],
  hints: [
    'Make the field an object holding a value and an expiry time, with None meaning it never expires. Level 3 then changes almost nothing.',
    'Write one helper that returns the living fields of a key at a timestamp, and route get, delete and both scans through it.',
    'scan is scan_by_prefix with an empty prefix. Write one of them.',
    'Store the remaining lifetime in a backup, not the absolute expiry. That is what makes the restore rebase correctly.',
    'Restore replaces the store rather than merging into it. Build a fresh mapping and swap it in.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Why is there a timestamp on level 1 methods that ignore it?</strong> Because level 3 makes data expire. A signature that has to grow later is a rewrite, so it is there from the start.</li>
  <li><strong>Is expiry inclusive or exclusive?</strong> The field dies at timestamp plus ttl. That second is already too late.</li>
  <li><strong>Does anything sweep expired data?</strong> No. Expiry is evaluated on read, which means exactly one place should decide liveness.</li>
  <li><strong>Does a plain set clear an existing ttl?</strong> Yes, and a new ttl restarts the clock. Ask, because merging the two is a plausible alternative.</li>
  <li><strong>Does a backup store absolute expiry or time remaining?</strong> Time remaining. This is the level 4 trap in one question.</li>
  <li><strong>What if there is no backup at or before the requested moment?</strong> Nothing happens. Silence is a decision, so state it.</li>
</ul>

<h3>How to approach a multi-level assessment</h3>
<ul>
  <li>Read every level before writing anything. The levels are published, and the design is chosen by the last one, not the first.</li>
  <li>Ask what each level adds to the data model. Here: fields, then ordering, then a lifetime, then a snapshot.</li>
  <li>Spend the first minutes on the value representation. Everything else is mechanical.</li>
  <li>Budget for the fact that levels are cumulative. Level 1 tests still have to pass after level 4 exists.</li>
</ul>

<h3>Entities and who owns what</h3>
<table>
  <tr><th>Class</th><th>Owns</th><th>Answers</th></tr>
  <tr><td>Field</td><td>a value and an expiry, where None means never</td><td>am I alive at this timestamp, how long do I have left</td></tr>
  <tr><td>Database</td><td>key to field mapping, and the backup list</td><td>read, write, scan, snapshot, restore</td></tr>
</table>
<p>Two classes is the whole design. The one that people leave out is Field, and leaving it out is what makes level 3 a rewrite.</p>

<h3>A value is not a string</h3>
<ul>
  <li>A nested dict of strings passes levels 1 and 2 in a few minutes.</li>
  <li>Then level 3 arrives and every field needs an expiry alongside it. Storing a tuple works and reads badly at every call site.</li>
  <li>A small Field object with value and expires_at costs four lines at level 1 and absorbs level 3 without touching anything else.</li>
  <li>This is the single decision the problem is built to test, and it is made before you know it matters.</li>
</ul>

<h3>The code that carries the idea</h3>
<pre><code>class Field:
    def alive(self, timestamp):
        return self.expires_at is None or timestamp &lt; self.expires_at

    def remaining(self, timestamp):
        return None if self.expires_at is None else self.expires_at - timestamp


def _fields(self, timestamp, key):
    record = self._records.get(key, {})
    return {n: f for n, f in record.items() if f.alive(timestamp)}   # one liveness site


def scan(self, timestamp, key):
    return self.scan_by_prefix(timestamp, key, '')                   # one traversal</code></pre>
<ul>
  <li>Four public methods need to skip expired fields. Routing all of them through <code>_fields</code> means the off by one can only be written once.</li>
  <li><code>remaining</code> exists purely for level 4. It is the reason the backup can be time shifted at all.</li>
  <li><code>scan</code> defined in terms of <code>scan_by_prefix</code> keeps the ordering rule in one place.</li>
</ul>

<h3>Relative time in the snapshot</h3>
<ul>
  <li>Backing up the absolute expiry is the natural first attempt and it is wrong.</li>
  <li>A restore moves data to a later moment, so anything saved with an absolute deadline comes back already dead.</li>
  <li>Saving what was left, and adding it to the restore timestamp, makes the snapshot mean the same thing whenever it is replayed.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>set</code> and <code>get</code>: O(1) amortised, though get filters through <code>_fields</code>, which makes it O(f) in the fields on that key as written. Checking the single field directly would make it O(1).</li>
  <li><code>scan_by_prefix</code>: O(f log f) for the sort. A sorted structure per key would make it O(matching) at the cost of slower writes.</li>
  <li><code>backup</code>: O(n) over every key and field.</li>
  <li><code>restore</code>: O(b) to find the snapshot plus O(n) to rebuild. Keeping backups sorted allows a binary search for the snapshot.</li>
  <li>Memory: O(n) live plus O(n) per retained backup, which is the honest cost of point in time restore.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Treating the expiry second as still alive, which is off by one everywhere and passes most cases.</li>
  <li>Letting delete succeed on an expired field, so a caller believes it removed something real.</li>
  <li>Backing up keys that are empty or fully expired, which makes the returned count wrong.</li>
  <li>Merging a restore into the current data instead of replacing it.</li>
  <li>Restoring the newest backup rather than the newest one at or before the requested moment.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Active expiry.</strong> Lazy expiry never frees memory for keys nobody reads. Redis samples randomly, which is a nice thing to know.</li>
  <li><strong>Incremental backups.</strong> Full snapshots are O(n) each. Copy on write or a delta log is the production answer.</li>
  <li><strong>Transactions.</strong> Grouping writes so a partial failure rolls back changes the write path into a staged one.</li>
  <li><strong>Secondary indexes.</strong> Scanning by value rather than by field name needs a second structure kept in step with the first.</li>
  <li><strong>Concurrency.</strong> A read that filters on liveness while a write is landing is where you would introduce versions or a lock per key.</li>
</ul>
`,
  classMap: {
    nodes: [
      {
        name: 'Database',
        owns: [
          'key to its fields',
          'a snapshot per backup'
        ],
        answers: [
          'what is live right now',
          'what did this look like at that time'
        ]
      },
      {
        name: 'Field',
        owns: [
          'its value',
          'when it expires, if ever'
        ],
        answers: [
          'am I still alive at this timestamp',
          'how long have I got left'
        ]
      }
    ],
    edges: [
      {
        from: 'Database',
        to: 'Field',
        label: 'owns n'
      }
    ],
    flows: {
      set_with_ttl: [
        'Database',
        'Field'
      ],
      get: [
        'Database',
        'Field'
      ],
      scan_by_prefix: [
        'Database',
        'Field'
      ],
      restore: [
        'Database',
        'Field'
      ]
    }
  },
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./in-memory-database.tests.json').then((module) => module.default as TestCase[]),
}
