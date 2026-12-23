import type { Problem } from '../types'
import { testsFrom } from '../tests'
import referencePython from './in-memory-database.reference.py?raw'
import runnerPython from './in-memory-database.runner.py?raw'
import starterPython from './in-memory-database.starter.py?raw'

const description = `
<h3>Your task</h3>
<p>Build <code>Database</code>, a key-value store where each key contains named fields. For example, key alice might contain field city with value Boston. Later levels add scans, expiry, and snapshots.</p>
<h3>Data and time</h3>
<ul>
<li>Keys, fields, and values are non-empty strings without spaces. Keep values as strings: <code>"00042"</code> must stay <code>"00042"</code>. Field names are unique within each key.</li>
<li>Every method takes an integer timestamp first, measured in seconds. Calls arrive in nondecreasing time order; equal timestamps are allowed.</li>
<li>Methods never raise exceptions. Keep the same database across calls. All four levels are core.</li>
</ul>
<pre><code>class Database:
    def __init__(self)</code></pre>
<p>Each level builds on the earlier levels. Implement the public methods shown in the starter; helper classes and internal structure are your choice.</p>
<p class="note">All four levels are core.</p>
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
  difficulty: 'Hard',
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
<h3>Your task</h3>
<p>Store, read, and delete fields. Timestamps do not affect the result yet.</p>
<pre><code>class Database:
    def set(self, timestamp: int, key: str, field: str, value: str) -&gt; None
    def get(self, timestamp: int, key: str, field: str) -&gt; str | None
    def delete(self, timestamp: int, key: str, field: str) -&gt; bool</code></pre>
<h3>Methods</h3>
<ul>
<li><code>set(timestamp, key, field, value)</code>: create or replace the field, creating its key if needed. Return <code>None</code>.</li>
<li><code>get(timestamp, key, field)</code>: return the stored string, or <code>None</code> if the key or field is missing.</li>
<li><code>delete(timestamp, key, field)</code>: remove the field and return <code>True</code>. Return <code>False</code> if it is missing, including after an earlier delete.</li>
</ul>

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
<h3>Your task</h3>
<p>List the fields of a key, optionally filtered by their prefix. Timestamps still have no effect.</p>
<pre><code>class Database:
    def scan(self, timestamp: int, key: str) -&gt; list[str]
    def scan_by_prefix(self, timestamp: int, key: str, prefix: str) -&gt; list[str]</code></pre>
<h3>New methods</h3>
<ul>
<li><code>scan(timestamp, key)</code>: return every field as <code>"field(value)"</code>, for example <code>"name(alice)"</code>.</li>
<li><code>scan_by_prefix(timestamp, key, prefix)</code>: return the same entries, keeping only field names that start with prefix. A name equal to the prefix matches too.</li>
<li>Sort both lists by field name in ascending string order: f1, f10, f2. Return <code>[]</code> if the key is missing, has no fields, or has no matches.</li>
</ul>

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
<h3>Your task</h3>
<p>Add fields that disappear after a fixed time-to-live (TTL), measured in seconds.</p>
<pre><code>class Database:
    def set_with_ttl(self, timestamp: int, key: str, field: str, value: str, ttl: int) -&gt; None</code></pre>
<h3>set_with_ttl(timestamp, key, field, value, ttl)</h3>
<ul>
<li>Create or replace the field and return <code>None</code>. Its expiry is <code>timestamp + ttl</code>, where ttl is an integer at least 1.</li>
<li>The field is visible before its expiry and missing at the expiry timestamp itself and afterwards. Every earlier method must respect this: get returns None, delete returns False, and scans omit it.</li>
<li>Overwriting with set_with_ttl replaces both value and expiry. Overwriting with ordinary set removes the expiry. Check time when a method is called; no background timer is needed.</li>
</ul>
<h3>Constraints</h3>
<ul>
  <li><code>ttl</code> is an <code>int</code> of at least <code>1</code>.</li>
</ul>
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
<h3>Your task</h3>
<p>Save snapshots of the database and restore an earlier snapshot while preserving each field's remaining lifetime.</p>
<pre><code>class Database:
    def backup(self, timestamp: int) -&gt; int
    def restore(self, timestamp: int, time_to_restore: int) -&gt; int</code></pre>
<h3>backup(timestamp)</h3>
<ul>
<li>Save every currently visible field, keeping its value and remaining TTL. Fields without expiry stay permanent. Omit keys with no visible fields.</li>
<li>Return the number of keys saved. Tag the snapshot with this timestamp and keep earlier snapshots too.</li>
</ul>
<h3>restore(timestamp, time_to_restore)</h3>
<ul>
<li>Choose the latest snapshot at or before time_to_restore. For equal snapshot timestamps, choose the one saved last. The target time is never later than the call time.</li>
<li>Replace the entire current database with that snapshot and return its key count. A field saved with r seconds remaining now expires at <code>timestamp + r</code>. Keep all snapshots for future restores.</li>
<li>If no suitable snapshot exists, return <code>0</code> without changing anything. For example, a field saved with 5 seconds left and restored at 100 expires at 105, regardless of its original expiry.</li>
</ul>
<h3>Constraints</h3>
<ul>
  <li><code>time_to_restore</code> is never later than <code>timestamp</code>.</li>
</ul>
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
  loadTests: testsFrom('in-memory-database'),
}
