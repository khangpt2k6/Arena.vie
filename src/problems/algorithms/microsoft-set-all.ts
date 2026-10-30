import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './microsoft-set-all.leetcode.json'
import referenceJavaScript from './microsoft-set-all.reference.js?raw'
import referencePython from './microsoft-set-all.reference.py?raw'
import starterJavaScript from './microsoft-set-all.starter.js?raw'
import starterPython from './microsoft-set-all.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Implement a <code>SetAllMap</code> class: a map from string keys to
non-negative integers that can overwrite every key at once in O(1). Each
level adds methods to the same class.</p>
<p>Each test case is two lines: the operations, then their arguments. The
judge builds the object with the first operation and calls the rest in order.
The expected output is the return value of each call, with <code>null</code>
for the constructor and for methods that return nothing.</p>
`

const source = `
<p>Glassdoor has this question again and again from Microsoft's Israel site,
for interns and new grads:
<a href="https://www.glassdoor.com/Interview/Microsoft-Interview-E1651-RVW101559538.htm" target="_blank" rel="noreferrer">November 2025</a>,
<a href="https://www.glassdoor.com/Interview/Microsoft-Interview-E1651-RVW104283832.htm" target="_blank" rel="noreferrer">2026</a>,
<a href="https://www.glassdoor.com/Interview/Microsoft-Interview-E1651-RVW98917077.htm" target="_blank" rel="noreferrer">2025</a> and
<a href="https://www.glassdoor.com/Interview/Microsoft-Interview-E1651-RVW94358881.htm" target="_blank" rel="noreferrer">January 2025</a>.
Every report names <code>set</code>, <code>get</code> and <code>setAll</code>
in O(1). No US report names it, so treat it as a strong pattern rather than a
Redmond favorite: it is the shortest version of the "store a version, compare
on read" trick that storage teams lean on.</p>
<p>The second level, a bulk add and deleting keys, is this
version's choice of follow-up. A Redmond intern in September 2025
(<a href="https://www.glassdoor.com/Interview/Microsoft-Interview-E1651-RVW100255157.htm" target="_blank" rel="noreferrer">report</a>)
was asked to build a hash map from scratch on top of the same kind of round,
which the editorial covers as a follow-up.</p>
`

export const microsoftSetAll: Problem = {
  slug: 'microsoft-set-all',
  title: 'Set All in O(1)',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['microsoft'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Design', 'Hash map', 'Versioning'],
  oopFocus: [
    'Record a bulk write once instead of visiting every key',
    'Tag every write with a version so a read can tell which one is newer',
    'Store a value relative to a running total so later adds apply for free',
  ],
  summary:
    'A map with set, get and setAll all in O(1), then a bulk add and deletes, solved with versions instead of loops.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Set all',
      goal: 'A version per write, compared on read',
      description: 'Set and get keys, and overwrite every key with one setAll call in O(1).',
      statement: `
<p>Implement the following methods in the <code>SetAllMap</code> class:</p>
<ul>
  <li><code>SetAllMap()</code> creates an empty map.</li>
  <li><code>void set(string key, int value)</code> sets <code>key</code> to <code>value</code>, adding the key if it is new.</li>
  <li><code>int get(string key)</code> returns the value of <code>key</code>, or <code>-1</code> if the key is not in the map.</li>
  <li><code>void setAll(int value)</code> sets every key currently in the map to <code>value</code>.</li>
</ul>
<ul>
  <li><code>setAll</code> only changes keys that exist when it is called. It does not add keys.</li>
  <li>A key set after a <code>setAll</code> keeps its own value.</li>
  <li>Every method must run in O(1).</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= key.length &lt;= 10</code>, letters and digits. Keys are case sensitive.</li>
  <li><code>0 &lt;= value &lt;= 10<sup>6</sup></code></li>
  <li>At most <code>2 * 10<sup>4</sup></code> calls per case.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case sets 8,000 keys and then makes
3,000 <code>setAll</code> calls between gets, with a 300 ms limit. Does
every call in your solution stay O(1)?</p>
`,
    },
    {
      level: 2,
      minutes: 20,
      title: 'Add all and remove',
      goal: 'A running total that later reads add back',
      description: 'Add a delta to every key in O(1), and remove keys.',
      statement: `
<p>Add the following methods:</p>
<ul>
  <li><code>void addAll(int delta)</code> adds <code>delta</code> to the value of every key currently in the map.</li>
  <li><code>boolean remove(string key)</code> removes <code>key</code>. Returns <code>true</code> if the key was in the map, <code>false</code> otherwise.</li>
</ul>
<ul>
  <li>All level 1 rules still apply, and every method must still run in O(1).</li>
  <li>Like <code>setAll</code>, <code>addAll</code> only changes keys that exist when it is called. A key set later starts from the value it was set to.</li>
  <li><code>setAll</code> replaces every value, including any amount added by earlier <code>addAll</code> calls. Later <code>addAll</code> calls apply on top of it.</li>
  <li>A removed key reads <code>-1</code>, and later <code>setAll</code> and <code>addAll</code> calls skip it. Setting it again brings it back with the new value.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 constraints hold.</li>
  <li><code>0 &lt;= delta &lt;= 10<sup>6</sup></code>, so values never go negative.</li>
</ul>
<p><strong>Follow-up:</strong> how would you add <code>multiplyAll(int
factor)</code> in O(1)?</p>
`,
    },
  ],
  hints: [
    'Looping over every key in setAll is O(n). Instead, remember the setAll value, and decide on each get whether it applies to that key.',
    'It applies when the setAll happened after the key\'s last set. Keep a counter that goes up on every set and setAll, and store its value with each write.',
    'On get: if the key\'s version is older than the last setAll\'s version, return the setAll value, otherwise the key\'s own value.',
    'For addAll keep a running total of every delta. A set stores value minus the total so far; a get adds the total back. Only the adds made after the set survive the subtraction.',
    'setAll stores its value minus the total in the same way, so adds made before it cancel out and adds made after it count. remove is a plain delete from the dictionary, so later bulk calls skip the key for free.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Does <code>setAll</code> create keys?</strong> No. It changes the keys that exist, and <code>get</code> on a key never set is still <code>-1</code>. Some versions say it does; ask, because it changes the code.</li>
  <li><strong>Does a set after <code>setAll</code> win?</strong> Yes. The newer write wins, whichever kind it is.</li>
  <li><strong>What is "O(1)" here?</strong> Every call, not amortized over a later rebuild. That rules out a lazy "apply on the next get" that still walks every key.</li>
  <li><strong>Can values be negative?</strong> No, which frees <code>-1</code> to mean "not there".</li>
</ul>

<h3>Level 1: versions</h3>
<p>Think of every write as an event with a time. A key's current value is
whichever event is newer: its own last <code>set</code>, or the last
<code>setAll</code>. So store the time with each write and compare on
read.</p>
<pre><code>class SetAllMap:
    def __init__(self):
        self.entries = {}       # key -&gt; (value, version)
        self.version = 0
        self.all_value = 0
        self.all_version = -1   # no setAll yet

    def set(self, key, value):
        self.version += 1
        self.entries[key] = (value, self.version)

    def get(self, key):
        if key not in self.entries:
            return -1
        value, version = self.entries[key]
        return self.all_value if version &lt; self.all_version else value

    def setAll(self, value):
        self.version += 1
        self.all_value, self.all_version = value, self.version</code></pre>
<ul>
  <li>One counter for both kinds of write. Two separate counters cannot be compared.</li>
  <li>A real clock is a trap: two calls in the same millisecond tie. A counter never does.</li>
</ul>

<h3>Level 2: a running total</h3>
<p>An add has to reach every key that existed before it and none set after
it. Keep <code>added</code>, the sum of every delta so far. A write stores
its value minus <code>added</code> at that moment, and a read adds
<code>added</code> back. What survives is exactly the sum of the deltas made
after the write.</p>
<pre><code>    def set(self, key, value):
        self.version += 1
        self.entries[key] = (value - self.added, self.version)

    def get(self, key):
        if key not in self.entries:
            return -1
        stored, version = self.entries[key]
        if version &lt; self.all_version:
            stored = self.all_value
        return stored + self.added

    def setAll(self, value):
        self.version += 1
        self.all_value, self.all_version = value - self.added, self.version

    def addAll(self, delta):
        self.added += delta

    def remove(self, key):
        return self.entries.pop(key, None) is not None</code></pre>
<p><code>setAll</code> goes through the same subtraction, so adds made before
it cancel out and adds made after it count. <code>remove</code> needs nothing
special: a key that is not in the dictionary reads <code>-1</code> and has
nothing for a bulk call to change.</p>

<h3>Complexity</h3>
<p>Every method is O(1) time. Memory is O(k) for k keys in the map.</p>

<h3>Common traps</h3>
<ul>
  <li>Looping in <code>setAll</code> or <code>addAll</code>. Correct and O(n) per call; the hidden case with 8,000 keys runs out of time.</li>
  <li>Clearing the dictionary in <code>setAll</code>. Every key then reads <code>-1</code>.</li>
  <li>A set made after a <code>setAll</code> keeping the version from before it, for example by updating the value in place without a new version. The key then still looks older than the setAll and reads the setAll value.</li>
  <li>Adding the total to the key's stored value but not to the setAll value, or the other way round.</li>
  <li>Returning <code>value or -1</code>, which turns a real 0 into <code>-1</code>.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong><code>multiplyAll(factor)</code>.</strong> Keep a global affine map <code>x -&gt; m * x + a</code>. A write stores the inverse of the current map applied to its value, which needs division, so do it modulo a prime with a modular inverse. That is LeetCode 1622, Fancy Sequence.</li>
  <li><strong>A hash map from scratch.</strong> A Redmond intern was asked for it in 2025. Use an array of buckets, each a linked list of (key, value) nodes. Hash the key, take it modulo the bucket count, and walk the list. When the number of entries passes 0.75 times the bucket count, double the buckets and reinsert everything; that keeps the lists short and gives amortized O(1).</li>
  <li><strong>Many threads.</strong> One lock around every method is correct. With the version trick a <code>setAll</code> writes two fields, so a reader must never see the new version with the old value: guard them together, or pack them into one immutable pair and swap the reference.</li>
  <li><strong>Where storage uses this.</strong> "Mark everything older than version v as replaced" is how a store handles a bulk overwrite or a truncate without touching every record: write one marker, compare versions on read, and let a background job clean up later. Azure Storage's append only stream layer leans on the same idea, writing new records and garbage collecting the old ones instead of rewriting in place.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./microsoft-set-all.tests.json').then((module) => module.default as TestCase[]),
}
