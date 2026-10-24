import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './rippling-snapshot-map.leetcode.json'
import referenceJavaScript from './rippling-snapshot-map.reference.js?raw'
import referencePython from './rippling-snapshot-map.reference.py?raw'
import starterJavaScript from './rippling-snapshot-map.starter.js?raw'
import starterPython from './rippling-snapshot-map.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Build a key-value map that can take snapshots, <code>SnapshotMap</code>.
Keys are strings and values are non-negative integers. A snapshot freezes the
value of every key at the moment it is taken, and later writes never change
what it holds. Each level adds to the same class.</p>

<p>Each case is two lines: the operations, then their arguments. The judge
builds the object with the first one and calls the rest in order. The answer
is what each call returned, with <code>null</code> for the constructor and for
a method that returns nothing.</p>
`

const source = `
<p>InterviewDB lists
<a href="https://www.interviewdb.io/question/rippling/snapshot-map" target="_blank" rel="noreferrer">Snapshot Map</a>
among Rippling's coding questions, tagged for the phone screen and the onsite,
with 2 reports, the last one on 5 September 2026. InterviewDB does not tag the
level.</p>
<p>The question text there is locked, so this statement is reconstructed from
the name. It is modeled on LeetCode 1146, Snapshot Array, with string keys in
place of array indices. The second level, deleting a key while older snapshots
keep it, is a common follow-up to that problem and this version's choice. Ask
in the real round what a deletion should do to old snapshots, and whether
values can be negative.</p>
<p>Microsoft asks the same shape: the
<a href="https://www.1point3acres.com/interview/company/microsoft" target="_blank" rel="noreferrer">1point3acres Microsoft bank</a>
lists a key-value store with snapshots (versioning, MVCC), last reported in
March 2026, with no level given. Azure Blob snapshots work the same way: a
read-only version of a blob at a point in time that later writes leave
alone.</p>
<p>MongoDB asks something close: InterviewDB's
<a href="https://www.interviewdb.io/question/mongodb" target="_blank" rel="noreferrer">MongoDB list</a>
has "SnapID" as a phone screen question, 3 reports, the last on 15 April
2026, with the body locked and no level. LeetCode 1146, Snapshot Array, is
also on MongoDB's LeetCode company list.</p>
`

export const ripplingSnapshotMap: Problem = {
  slug: 'rippling-snapshot-map',
  title: 'Snapshot Map',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['rippling', 'microsoft', 'mongodb'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Design', 'Hash map', 'Binary search', 'Versioning'],
  oopFocus: [
    'Store what changed per key instead of a copy of the whole map per snapshot',
    'Keep one entry per snap id so a binary search lands on the right one',
    'Record a deletion in the history instead of erasing the history',
  ],
  summary:
    'A map with snapshots: put, get, snap, and read any key as of an old snapshot without copying the map, then remove keys while older snapshots keep them.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 20,
      title: 'Snapshots',
      goal: 'A history per key and a binary search over snap ids',
      description: 'Put and get values, take snapshots, and read a key as of any snapshot.',
      statement: `
<p>Implement the <code>SnapshotMap</code> class:</p>
<ul>
  <li><code>SnapshotMap()</code> starts with no keys and no snapshots.</li>
  <li><code>void put(string key, int value)</code> sets the current value of <code>key</code> to <code>value</code>, adding the key if it is new.</li>
  <li><code>int get(string key)</code> returns the current value of <code>key</code>, or <code>-1</code> if it has no value.</li>
  <li><code>int snap()</code> takes a snapshot of the whole map and returns its snap id. The first call returns <code>0</code>, and each later call returns one more than the call before.</li>
  <li><code>int getAt(string key, int snapId)</code> returns the value <code>key</code> had when snapshot <code>snapId</code> was taken, or <code>-1</code> if it had no value then.</li>
</ul>
<p>A snapshot holds the last value written to each key before
<code>snap()</code> was called. Writes made after it, including the first
write to a key it never saw, do not change what <code>getAt</code> returns
for it.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= key.length &lt;= 10</code>, letters and digits. Keys are case sensitive.</li>
  <li><code>0 &lt;= value &lt;= 10<sup>9</sup></code></li>
  <li><code>snapId</code> is always an id that <code>snap()</code> has already returned.</li>
  <li>At most <code>2 * 10<sup>4</sup></code> calls per case.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case puts 1,800 keys, then writes
one key before each of 4,600 snapshots, then makes 3,400 <code>getAt</code>
calls, with a 300 ms limit. Copying the map on every <code>snap</code> gives
the right answers and runs past the limit. Scanning a key's whole history on
every <code>getAt</code> is over ten times slower than a binary search there.
Can you make <code>snap</code> O(1) and <code>getAt</code> O(log s) for s
snapshots?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Remove',
      goal: 'Delete in the present without rewriting the past',
      description: 'Remove keys while snapshots taken earlier keep their values.',
      statement: `
<p>Keys can now be deleted. Add one method:</p>
<ul>
  <li><code>boolean remove(string key)</code> deletes <code>key</code> from the current map. It returns <code>true</code> if the key had a value, and <code>false</code> if it had none: it was never put, or it was already removed.</li>
</ul>
<p>A remove changes the present, not the past:</p>
<ul>
  <li>After it, <code>get(key)</code> returns <code>-1</code> until the key is put again.</li>
  <li>A snapshot taken after the remove has no value for the key, so <code>getAt</code> returns <code>-1</code> for it.</li>
  <li>A snapshot taken before the remove keeps the value the key had then.</li>
  <li>Putting the key again later works as usual. A remove and a put before the same snap follow the level 1 rule: the last write before the snap is the one the snapshot holds.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 constraints hold.</li>
</ul>
<p><strong>Follow-up:</strong> suppose old snapshots could be released with a
<code>release(snapId)</code> call. How would you drop the history entries
that no snapshot still held can reach?</p>
`,
    },
  ],
  hints: [
    'Copying the map on every snap makes snap cost as much as the number of keys. Store changes instead: for each key, a history of (snap id, value) pairs.',
    'Keep a counter for the snap id being built. A put writes into that id. snap() returns the counter and then adds one, so the id it returns is the one the earlier writes belong to.',
    'If the last entry in a key\'s history already has the current snap id, overwrite its value instead of appending. Each history then has at most one entry per snap id, in increasing order.',
    'getAt(key, snapId) wants the last entry whose snap id is at most snapId. Binary search the snap ids: bisect_right(ids, snapId) - 1 in Python. An index of -1 means the key had no value yet.',
    'For remove, write a tombstone (-1 works, since values are never negative) into the history at the current snap id. Deleting the history would also erase the key from every older snapshot.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Is the snap id the one just taken, or the next one?</strong> The one just taken. The first <code>snap()</code> returns 0, and every write made before it belongs to snapshot 0.</li>
  <li><strong>What does <code>getAt</code> return for a key first put after the snap?</strong> <code>-1</code>. The snapshot was taken before the key existed.</li>
  <li><strong>Do several writes between two snaps all count?</strong> Only the last one. A snapshot holds one value per key.</li>
  <li><strong>What does a remove mean for history?</strong> Here it changes the present and the snapshots taken after it. Older snapshots keep the value. Ask, because "delete it everywhere" is a different problem.</li>
  <li><strong>Can a value be negative?</strong> No, which frees <code>-1</code> to mean "no value" inside the data structure too.</li>
  <li><strong>How many keys and snapshots?</strong> Thousands of each, so anything that costs keys times snapshots is out.</li>
</ul>

<h3>One history per key</h3>
<p>A snapshot does not need its own copy of the map. Most keys do not change
between two snaps, so store what changed: for each key, the snap ids it was
written in and the value it held at the end of each. <code>snap()</code> then
only moves a counter.</p>
<pre><code>from bisect import bisect_right

class SnapshotMap:
    def __init__(self):
        self.ids = {}       # key -&gt; snap ids it was written in, increasing
        self.values = {}    # key -&gt; the value at the end of each of those
        self.snap_id = 0    # the id the next snap() returns

    def put(self, key, value):
        ids = self.ids.setdefault(key, [])
        values = self.values.setdefault(key, [])
        if ids and ids[-1] == self.snap_id:
            values[-1] = value          # same snap: overwrite in place
        else:
            ids.append(self.snap_id)
            values.append(value)

    def get(self, key):
        values = self.values.get(key)
        return values[-1] if values else -1

    def snap(self):
        self.snap_id += 1
        return self.snap_id - 1

    def getAt(self, key, snapId):
        ids = self.ids.get(key, [])
        index = bisect_right(ids, snapId) - 1
        return self.values[key][index] if index &gt;= 0 else -1</code></pre>
<ul>
  <li>Writes are tagged with the id being built, the one the next <code>snap()</code> will return. That is what makes a put right after <code>snap()</code> invisible to the snapshot it returned.</li>
  <li><code>bisect_right(ids, snapId)</code> is the number of entries at or before <code>snapId</code>, so one less is the last of them. Zero entries means the key had no value yet.</li>
  <li>Two parallel lists keep the search on plain integers. A list of <code>(id, value)</code> pairs works too, searched with <code>bisect_right(pairs, (snapId, float('inf')))</code>.</li>
  <li>JavaScript has no <code>bisect</code>, so write the search: find the first index whose id is greater than <code>snapId</code>, and step back one.</li>
</ul>

<h3>Level 2: a tombstone, not a deletion</h3>
<pre><code>def remove(self, key):
    if self.get(key) == -1:
        return False
    self.put(key, -1)   # a tombstone at the current snap id
    return True</code></pre>
<p>The tombstone goes through the same path as any write, so the level 1
rules carry over for free. A remove and a put before the same snap collapse
into whichever came last. A snapshot taken after the remove finds the
tombstone and returns <code>-1</code>. A snapshot taken before it finds the
older entry. Values are never negative here, so <code>-1</code> can be the
tombstone. If any integer were allowed, store a sentinel object instead
(<code>None</code> in Python, <code>undefined</code> in JavaScript) and map it
to "no value" on the way out.</p>

<h3>Complexity</h3>
<p><code>put</code>, <code>get</code>, <code>snap</code> and
<code>remove</code> are O(1), amortized for the list appends.
<code>getAt</code> is O(log h), where h is the number of snapshots the key
was written in, at most s. Memory is O(writes), and writes before the same
snap share one entry, so it never grows to keys times snapshots.</p>

<h3>Next to the other versioned stores</h3>
<ul>
  <li><strong>Key-Value Store with Transactions</strong> (<code>rippling-kv-transactions</code>) is a different problem. Its nested transactions let a rollback throw away recent writes, but there is no way to read an old version of the store.</li>
  <li><strong>Time-Based Key-Value Store</strong> (<code>time-based-kv-store</code>, LeetCode 981) is the close cousin. There the caller passes a timestamp on every write, and every write is its own version. Here the map numbers its own versions with <code>snap()</code>, and all the writes between two snaps fold into one entry. The binary search is the same.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Copying the map on every <code>snap</code>. It is correct and easy to explain, and it costs O(keys) time and memory per snap. The hidden case with 1,800 keys and 4,600 snapshots runs out of time with it.</li>
  <li>Appending a second entry for the same snap id. The history then grows with every write instead of every snapshot, and a search that stops at the first matching id (<code>bisect_left</code>, or a hand written search that returns on equality) can land on an older write and return a stale value.</li>
  <li>Off by one on the snap id: returning the counter after adding one, so the first <code>snap()</code> returns 1, or tagging writes with the last id returned instead of the one being built.</li>
  <li>Scanning a key's history from one end on every <code>getAt</code>. Correct, and O(h) per call on a key written before every snapshot.</li>
  <li>Treating <code>0</code> as missing, for example <code>return self.current.get(key) or -1</code>.</li>
  <li>Deleting the key's history on remove. Every older snapshot then forgets the key.</li>
  <li>Returning <code>true</code> when removing a key that is already gone. Check the current value, not whether the key has a history.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Memory.</strong> A key that is not written between two snaps costs nothing for the later one, which is the whole point of the design. To save more, skip a put whose value equals the key's last entry.</li>
  <li><strong>Persistence.</strong> Append every put, remove and snap to a log on disk and replay it on start. Write a checkpoint of the current map now and then, so a restart only replays the log since the last one.</li>
  <li><strong>The whole map at a snapshot.</strong> Calling <code>getAt</code> for every key is O(k log s). If full reads are common, keep a full checkpoint every c snapshots plus the changes since, or use a persistent tree whose snap shares structure with the previous version.</li>
  <li><strong>The diff between two snapshots.</strong> Keep, per snap id, the list of keys written in it. The keys that may differ between snapshots a and b are the ones written in snaps a + 1 to b. Compare <code>getAt</code> at both ends for each of those keys, and skip the ones that ended where they started.</li>
  <li><strong>Releasing snapshots.</strong> If old snapshots can be dropped, each key only needs the last entry at or before the oldest snapshot still held, plus everything after it.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./rippling-snapshot-map.tests.json').then((module) => module.default as TestCase[]),
}
