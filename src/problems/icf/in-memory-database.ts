import type { Problem, TestCase } from '../types'
import referencePython from './in-memory-database.reference.py?raw'
import runnerPython from './in-memory-database.runner.py?raw'
import starterPython from './in-memory-database.starter.py?raw'

const description = `
<p>Design an in memory key value store where every key holds a set of named fields. It grows across four levels, from plain writes to expiring data and point in time snapshots.</p>
<p>Implement the <code>Database</code> class. Level 1 gives you the first three methods, and each later level adds the ones listed on it:</p>
<pre><code>def set(self, timestamp: int, key: str, field: str, value: str) -> None
def get(self, timestamp: int, key: str, field: str) -> str | None
def delete(self, timestamp: int, key: str, field: str) -> bool
def scan(self, timestamp: int, key: str) -> list[str]
def scan_by_prefix(self, timestamp: int, key: str, prefix: str) -> list[str]
def set_with_ttl(self, timestamp: int, key: str, field: str, value: str, ttl: int) -> None
def backup(self, timestamp: int) -> int
def restore(self, timestamp: int, time_to_restore: int) -> int</code></pre>
<p>The timestamp does nothing at all for the first two levels. It is in the signature from the start because level 3 makes data disappear on its own, and a design that has to grow a time argument later is a design that gets rewritten.</p>

<h3>Constraints</h3>
<ul>
  <li><code>timestamp</code> and <code>ttl</code> are <code>int</code> seconds. Timestamps never go backwards, two calls may share one, and there are no floats anywhere.</li>
  <li>Keys, field names and values are all <code>str</code>, including values that look numeric: <code>'10'</code> is the string <code>'10'</code>, so never convert it to a number.</li>
  <li>Nothing raises. A method that cannot do what was asked returns <code>None</code>, <code>False</code> or an empty list, whichever its signature says.</li>
  <li>The two scans return joined <code>'field(value)'</code> strings, not a dict and not pairs.</li>
</ul>
`

export const inMemoryDatabase: Problem = {
  slug: 'in-memory-database',
  title: 'In Memory Database',
  difficulty: 'Medium',
  category: 'icf',
  group: 'simulation',
  topics: ['Simulation', 'Expiry', 'Snapshots'],
  oopFocus: [
    'Model a value as an object once it grows a second attribute',
    'Filter expired data in one place instead of at every call site',
    'Snapshot relative state so it can be replayed at a new time',
  ],
  summary:
    'A four level key value store: fields on a key, ordered scans, per field expiry, then backup and restore with lifespans that survive the trip.',
  description,
  levels: [
    {
      level: 1,
      title: 'Fields on a key',
      goal: 'Set, get, delete',
      description: 'The storage layer every later level builds on.',
      statement: `
<h4>Methods this level</h4>
<pre><code>def set(self, timestamp: int, key: str, field: str, value: str) -> None
def get(self, timestamp: int, key: str, field: str) -> str | None
def delete(self, timestamp: int, key: str, field: str) -> bool</code></pre>
<ul>
  <li><code>set</code> writes the value, creating the key when it is new and overwriting the field when it already exists. It returns nothing, so do not return <code>True</code>.</li>
  <li><code>get</code> returns the stored <code>str</code>, or <code>None</code> when the key or the field is not there. A missing value is <code>None</code>, never the empty string.</li>
  <li><code>delete</code> returns a <code>bool</code>: <code>True</code> when a field was removed, <code>False</code> when there was nothing to remove.</li>
</ul>
<p>Deleting the last field of a key is allowed. What happens to the empty key is your choice, as long as nothing later reports it as holding data.</p>
<p>Decide now whether a field is a bare string in a nested dict. Level 3 gives it an expiry time.</p>
`,
    },
    {
      level: 2,
      title: 'Ordered scans',
      goal: 'Read a whole key back',
      description: 'Two read methods with one ordering rule.',
      statement: `
<h4>New methods this level</h4>
<pre><code>def scan(self, timestamp: int, key: str) -> list[str]
def scan_by_prefix(self, timestamp: int, key: str, prefix: str) -> list[str]</code></pre>
<ul>
  <li><code>scan</code> returns a <code>list</code> with one string per field on the key, each shaped <code>'name(alice)'</code>, sorted by field name ascending. A missing key gives <code>[]</code>, never <code>None</code>.</li>
  <li><code>scan_by_prefix</code> is the same, restricted to field names that start with the prefix.</li>
  <li>A key with nothing on it returns an empty list, and so does a key that was never written.</li>
</ul>
<p>Sorting is plain text ordering, so <code>f1</code>, <code>f10</code> and <code>f2</code> come back in that order.</p>
`,
    },
    {
      level: 3,
      title: 'Expiring fields',
      goal: 'Data that removes itself',
      description: 'A lifespan per field, and every read has to respect it.',
      statement: `
<h4>New method this level</h4>
<pre><code>def set_with_ttl(self, timestamp: int, key: str, field: str, value: str, ttl: int) -> None</code></pre>
<ul>
  <li>The field exists from <code>timestamp</code> and stops existing at <code>timestamp + ttl</code>. That second itself is already too late.</li>
  <li>A later <code>set</code> on the same field makes it permanent again. A later <code>set_with_ttl</code> restarts the lifespan from the new timestamp.</li>
  <li>An expired field is invisible everywhere: <code>get</code> returns <code>None</code>, <code>delete</code> returns <code>False</code>, and no scan reports it.</li>
</ul>
<p>Nothing sweeps in the background. Expiry is a question you answer when somebody reads, which means exactly one place should be deciding whether a field is still alive.</p>
`,
    },
    {
      level: 4,
      title: 'Backup and restore',
      goal: 'Snapshots that survive time travel',
      description: 'Save the whole store and replay it later.',
      statement: `
<h4>New methods this level</h4>
<pre><code>def backup(self, timestamp: int) -> int
def restore(self, timestamp: int, time_to_restore: int) -> int</code></pre>
<h4>Backup</h4>
<p>Saves every key that currently holds at least one living field, and returns how many keys that was. Expired fields and empty keys are not saved. The snapshot records how much time each field had left, not when it was going to expire.</p>
<h4>Restore</h4>
<p>Finds the most recent backup taken at or before <code>time_to_restore</code> and replaces the whole database with it, returning the number of keys restored. Anything written since is gone, whether or not the snapshot mentions that key.</p>
<p>A field that had 50 seconds left when it was saved now has 50 seconds left from <code>timestamp</code>. Permanent fields stay permanent.</p>
<p>With no backup at or before that moment, nothing happens at all and the return is 0.</p>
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

<h3>How to approach a multi level assessment</h3>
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

<h3>Follow ups the interviewer will reach for</h3>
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
