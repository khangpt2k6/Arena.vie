import type { Problem, TestCase } from '../types'
import cases from './in-memory-database.tests.json'
import referencePython from './in-memory-database.reference.py?raw'
import runnerPython from './in-memory-database.runner.py?raw'
import starterPython from './in-memory-database.starter.py?raw'

const description = `
<p>Build an in memory key value store where every key holds a set of named fields. It grows across four levels, from plain writes to expiring data and point in time snapshots.</p>

<h3>Conventions</h3>
<ul>
  <li>Every method takes a <code>timestamp</code> in seconds as its first argument. Timestamps never go backwards, and two calls may share one.</li>
  <li>Keys, field names and values are opaque strings. Nothing here parses them.</li>
  <li>A method that cannot do what was asked returns <code>None</code>, <code>False</code> or an empty list. Nothing here raises.</li>
</ul>

<p>The timestamp does nothing at all for the first two levels. It is in the signature from the start because level 3 makes data disappear on its own, and a design that has to grow a time argument later is a design that gets rewritten.</p>
`

export const inMemoryDatabase: Problem = {
  slug: 'in-memory-database',
  title: 'In Memory Database',
  difficulty: 'Medium',
  category: 'icf',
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
<ul>
  <li><code>set(timestamp, key, field, value)</code> writes the value, creating the key when it is new and overwriting the field when it already exists. It returns nothing.</li>
  <li><code>get(timestamp, key, field)</code> returns the value, or <code>None</code> when the key or the field is not there.</li>
  <li><code>delete(timestamp, key, field)</code> removes the field and returns <code>True</code>, or returns <code>False</code> when there was nothing to remove.</li>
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
  <li><code>scan</code> returns one <code>field(value)</code> string per field on the key, sorted by field name ascending.</li>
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
<p>The trap in this one is the shape of a stored value, and it is set at level 1.</p>
<h3>A value is not a string</h3>
<p>A nested dict of strings passes levels 1 and 2 in a few minutes, and then level 3 arrives and every field needs an expiry alongside it. Storing a tuple works and reads badly. A small <code>Field</code> object with <code>value</code> and <code>expires_at</code> costs four lines at level 1 and absorbs level 3 without touching anything else.</p>
<h3>Liveness in one place</h3>
<p>Four methods need to skip expired fields. If each of them checks, one of them eventually checks with the wrong comparison, and the bug only shows up on the exact expiry second. A single helper that returns the living fields of a key is the whole fix, and it makes <code>scan</code> a one line call into <code>scan_by_prefix</code>.</p>
<h3>Relative time in the snapshot</h3>
<p>Backing up the absolute expiry is the natural first attempt and it is wrong. A restore moves data to a later moment, so anything saved with an absolute deadline comes back already dead. Saving what was left, and adding it to the restore timestamp, is what makes the snapshot mean the same thing whenever it is replayed.</p>
<h3>Common traps</h3>
<ul>
  <li>Treating the expiry second as still alive, which is off by one everywhere and passes most cases.</li>
  <li>Letting <code>delete</code> succeed on an expired field, so a caller believes it removed something real.</li>
  <li>Backing up keys that are empty or fully expired, which makes the returned count wrong.</li>
  <li>Merging a restore into the current data instead of replacing it.</li>
  <li>Restoring the newest backup rather than the newest one at or before the requested moment.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
