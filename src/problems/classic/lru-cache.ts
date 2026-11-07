import type { Problem, TestCase } from '../types'
import referencePython from './lru-cache.reference.py?raw'
import runnerPython from './lru-cache.runner.py?raw'
import starterPython from './lru-cache.starter.py?raw'

const description = `
<h3>The idea</h3>
<p>A cache keeps recent answers close by, so you do not fetch them again. It
only has room for <code>capacity</code> entries. When it is full and a new key
arrives, it throws out the entry that was used longest ago. That rule is
called <strong>least recently used</strong>, or LRU.</p>

<p>This problem has two parts, like the real interview. Part 1 is the basic
cache. Part 2 is the follow-up the interviewer asks next, and it opens once
Part 1 passes.</p>

<pre><code>class LRUCache:
    def __init__(self, capacity)
    def get(self, key) -&gt; int
    def put(self, key, value) -&gt; None
    def size(self) -&gt; int
    def keys(self) -&gt; list[str]
    def stats(self) -&gt; dict[str, int]</code></pre>

<p>The starter also has a <code>Node</code> class with <code>key</code>,
<code>value</code>, <code>prev</code> and <code>next</code> fields, in case you
build your own linked list. The tests never use it.</p>

<h3>What counts as a use</h3>
<ul>
  <li>A key becomes the <strong>most recently used</strong> when
  <code>get</code> finds it or <code>put</code> writes it.</li>
  <li>A <code>get</code> that misses does not change the order.</li>
  <li><code>size</code>, <code>keys</code> and <code>stats</code> never change the order.</li>
</ul>

<h3>Counters</h3>
<ul>
  <li>The cache counts hits, misses and evictions. All three start at 0.</li>
  <li>A <code>get</code> that finds its key is a hit. One that does not is a miss.</li>
  <li><code>put</code> is never a hit or a miss.</li>
  <li>Each entry thrown out to make room is one eviction.</li>
</ul>

<h3>Rules for every part</h3>
<ul>
  <li><code>capacity</code> is an integer from 0 to 30,000. A cache of capacity 0 never stores anything.</li>
  <li>Keys are non-empty strings. Values are integers.</li>
  <li><code>get</code> and <code>put</code> must run in O(1) average time.
  <code>size</code> and <code>stats</code> run in O(1). <code>keys</code> runs
  in O(n) for n entries held.</li>
  <li>The tests check what <code>get</code>, <code>keys</code>,
  <code>size</code> and <code>stats</code> return. Scale cases run tens of
  thousands of calls under a time limit, so an O(n) <code>get</code> or
  <code>put</code> is too slow.</li>
</ul>
`

export const lruCache: Problem = {
  slug: 'lru-cache',
  title: 'LRU Cache',
  difficulty: 'Medium',
  companies: ['hubspot'],
  budgetMinutes: 40,
  category: 'classic',
  group: 'modelling',
  topics: ['Data structures', 'Linked list', 'Caching', 'Heap'],
  oopFocus: [
    'Separate the data structure from the policy that uses it',
    'Sentinel nodes to erase edge cases',
    'Keep an invariant across two parallel structures',
  ],
  summary:
    'Build an LRU cache with constant time reads and writes, then let entries expire on a clock without breaking it.',
  description,
  levels: [
    {
      level: 1,
      minutes: 25,
      title: 'A basic LRU cache',
      goal: 'get, put, size, keys and stats',
      description: 'Store entries, evict the least recently used one, count hits and misses.',
      statement: `
<h3>Part 1: a basic LRU cache</h3>
<p>Build the cache.</p>

<h3>LRUCache(capacity)</h3>
<p>Start an empty cache that holds at most <code>capacity</code> entries.</p>

<h3>get(key)</h3>
<p>Return the value for <code>key</code>, or <code>-1</code> if the key is not
in the cache.</p>
<ul>
  <li>On a hit, the key becomes the most recently used.</li>
  <li>A stored value of <code>0</code> is still a hit, and returns <code>0</code>.</li>
</ul>

<h3>put(key, value)</h3>
<p>Store <code>value</code> for <code>key</code>. Return nothing.</p>
<ul>
  <li>Key already there: replace the value and make it the most recently used. Nothing is evicted.</li>
  <li>New key and the cache is full: first throw out the least recently used
  entry, which counts one eviction. Then add the new key.</li>
  <li>New key and there is room: add it as the most recently used.</li>
  <li>Capacity 0: store nothing, and count no eviction.</li>
</ul>

<h3>size(), keys() and stats()</h3>
<ul>
  <li><code>size()</code> returns how many entries the cache holds.</li>
  <li><code>keys()</code> returns every key held, most recently used first. An
  empty cache returns <code>[]</code>.</li>
  <li><code>stats()</code> returns <code>{'hits': h, 'misses': m, 'evictions': e}</code>,
  with exactly those three keys.</li>
</ul>

<h3>Part 1 rule</h3>
<ul>
  <li>Entries never expire. The only way an entry leaves is by being evicted.</li>
</ul>

<h3>Example</h3>
<pre><code>cache = LRUCache(2)
cache.put('a', 1)
cache.put('b', 2)
cache.get('a')     # 1, now 'a' is the most recently used
cache.put('c', 3)  # full, so 'b' is evicted
cache.get('b')     # -1
cache.keys()       # ['c', 'a']
cache.size()       # 2
cache.stats()      # {'hits': 1, 'misses': 1, 'evictions': 1}</code></pre>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Entries that expire',
      goal: 'A ttl on put and a clock that ticks',
      description: 'The follow-up: entries can expire, and the cache gets its own clock.',
      statement: `
<h3>Part 2: entries that expire</h3>
<p>The interviewer's follow-up: "Some values go stale. Let a put say how long
its entry lives, and give the cache a clock."</p>
<p><code>put</code> takes one more argument, and there is one new method.</p>

<pre><code>    def put(self, key, value, ttl=None) -&gt; None
    def tick(self, seconds) -&gt; None</code></pre>

<h3>What changes</h3>
<ul>
  <li>The cache has its own clock. It starts at 0. Only
  <code>tick(seconds)</code> moves it, forward by <code>seconds</code>.</li>
  <li><code>ttl</code> means time to live. An entry written at time
  <code>t</code> with a <code>ttl</code> is alive while the clock is below
  <code>t + ttl</code>. Once the clock reaches <code>t + ttl</code>, it is gone.</li>
  <li><code>ttl=None</code> means the entry never expires, exactly like Part 1.</li>
  <li>Every <code>put</code> sets the expiry again from scratch. Writing an
  existing key with no <code>ttl</code> makes it live forever.</li>
  <li>A <code>get</code> never makes an entry live longer. It only changes the order.</li>
  <li>A gone entry acts as if it was never stored. <code>get</code> returns
  <code>-1</code> and counts a miss, and <code>keys</code> and
  <code>size</code> leave it out.</li>
  <li>A gone entry takes no space. If one entry of a full cache has expired, a
  new key fits without evicting anything.</li>
  <li>Expiring is not evicting. Evictions still count only entries thrown out to make room.</li>
  <li><code>ttl</code> is an integer, 1 or more. <code>seconds</code> is an integer, 0 or more.</li>
</ul>

<h3>Why this is harder</h3>
<p>In Part 1 the only way out was eviction from the back of the list, so the
map and the list always held exactly the live entries. Now an entry can die
anywhere in the list just because time passed.</p>
<ul>
  <li>If you only check the expiry inside <code>get</code>, then
  <code>size</code> and <code>keys</code> still count dead entries, and a full
  cache evicts a live entry while a dead one keeps its slot.</li>
  <li>Scanning every entry on every <code>tick</code> fixes that but is O(n)
  per call. A scale case ticks 30,000 times, so you need to find the entries
  that are due without looking at the rest. A <code>put</code> with a
  <code>ttl</code> may cost O(log n).</li>
</ul>

<h3>Example</h3>
<pre><code>cache = LRUCache(2)
cache.put('a', 1, 5)   # lives until time 5
cache.put('b', 2)      # never expires
cache.tick(4)
cache.get('a')         # 1, the time is 4
cache.tick(1)          # the time is 5, 'a' is gone
cache.get('a')         # -1
cache.keys()           # ['b']
cache.put('c', 3)      # 'a' left a free slot, nothing is evicted
cache.size()           # 2
cache.stats()          # {'hits': 1, 'misses': 1, 'evictions': 0}</code></pre>
`,
    },
  ],
  hints: [
    'A dict finds a key in O(1). A doubly linked list moves a node to the front and drops the back in O(1). You need both.',
    'Use sentinel nodes at both ends. Then insert and remove never check for an empty list or for being at an end.',
    'Let a small list class handle only pointer wiring and the cache class handle only policy. Mixing the two is where this problem goes wrong.',
    'After unlinking a node, delete its key from the dict. The two structures must always agree. Handle capacity 0 at the top of put.',
    'Part 2: checking the expiry only inside get is not enough. size, keys and a put into a full cache must not see dead entries either.',
    'Part 2: time only moves inside tick, so remove everything that is due right there. A min heap of (expires_at, node) gives the soonest expiry first. A later put can change a key\'s expiry, so skip heap entries that no longer match their node.',
  ],
  editorial: `
<h3>Part 1: a dict and a recency list</h3>
<p>Everyone knows the answer is a dict plus a doubly linked list. What this
problem really tests is whether you keep those two things apart. The rule that
forces the design is O(1) for three jobs: find a key, move it to the front,
drop the back. A dict does the first, a linked list does the other two, and
neither does all three alone.</p>

<table>
  <tr><th>Class</th><th>Owns</th><th>Answers</th></tr>
  <tr><td>Node</td><td>key, value, two neighbours</td><td>nothing, it is a record</td></tr>
  <tr><td>RecencyList</td><td>two sentinels and all pointer wiring</td><td>push front, unlink, move to front, who is at the back</td></tr>
  <tr><td>LRUCache</td><td>the key to node map, capacity, counters</td><td>is this key here, which entry goes when full</td></tr>
</table>

<p>Pointer wiring is where the bugs live, and it has nothing to do with the
idea of a cache. With the list in its own class, the cache reads as three ideas:
look up the dict, move to the front, drop the back.</p>

<pre><code>def put(self, key, value):
    node = self._nodes.get(key)
    if node is not None:                 # update: never evicts
        node.value = value
        self._order.move_to_front(node)
        return
    if self.capacity &lt;= 0:
        return
    if len(self._nodes) &gt;= self.capacity:
        self._drop(self._order.back())   # the only removal site
        self.evictions += 1
    node = Node(key, value)
    self._nodes[key] = node              # the only insertion site
    self._order.push_front(node)</code></pre>

<ul>
  <li>The early return on the update path stops an overwrite from evicting an unrelated entry.</li>
  <li>The capacity 0 guard comes before the eviction check, or a capacity 0
  cache tries to evict from an empty list.</li>
  <li><code>_drop</code> unlinks the node and deletes its dict key together.
  The list length always equals the dict size, and one removal site is how
  that stays true.</li>
  <li><code>get</code> and <code>put</code> are O(1). <code>keys</code> is O(n)
  because it walks the list.</li>
  <li>Common traps: counting a put as a hit or a miss, dropping the back node
  without deleting its key, and handling the empty and one element list by hand
  instead of using sentinels.</li>
</ul>

<h3>Part 2: entries can die in the middle</h3>
<p>The follow-up breaks the Part 1 promise that the dict holds exactly the live
entries. The tempting fix is to check the expiry inside <code>get</code> and
treat a dead entry as a miss. That leaves dead entries in <code>size</code>,
in <code>keys</code>, and in the capacity count, so a full cache evicts a live
entry while a dead one holds a slot.</p>

<p>The clean fix uses one fact: time only moves inside <code>tick</code>. So
remove dead entries right there, and every other method can keep trusting that
the dict holds only live entries. Nothing in Part 1 has to change.</p>

<pre><code>def tick(self, seconds):
    self._now += seconds
    for node in self._expiry.pop_due(self._now):
        self._drop(node)            # the same removal site as eviction

def _set_life(self, node, ttl):
    node.expires_at = None if ttl is None else self._now + ttl
    if node.expires_at is not None:
        self._expiry.push(node)</code></pre>

<ul>
  <li><code>ExpiryQueue</code> is a min heap of <code>(expires_at, node)</code>,
  so the soonest expiry is always on top. <code>tick</code> pops only the
  entries that are due and never looks at the rest.</li>
  <li>A second <code>put</code> to the same key changes its expiry, and an
  evicted node leaves its old heap entry behind. Searching the heap to fix that
  is O(n). Instead each heap entry remembers the expiry it was pushed with, and
  <code>pop_due</code> skips it when the node no longer agrees. This is called
  lazy deletion.</li>
  <li><code>_drop</code> clears the node's expiry, so a stale heap entry for an
  evicted node is skipped too.</li>
  <li>Expiry goes through <code>_drop</code> but does not add to evictions. The
  counter is for entries thrown out to make room.</li>
  <li>A put with a ttl is O(log n). Each heap entry is popped at most once, so
  <code>tick</code> is O(log n) per entry it removes.</li>
</ul>

<h3>What else they might ask</h3>
<ul>
  <li><strong>Why not OrderedDict.</strong> It is the right production answer
  in Python and it hides the exact structure the interview is asking about. Say both.</li>
  <li><strong>Thread safety.</strong> Every operation changes the list, so a
  plain lock serialises the whole cache. Sharding by key hash is the usual next step.</li>
  <li><strong>LFU.</strong> Evict the least frequently used entry instead. The
  dict stays, the recency list becomes a frequency structure, and the split you
  already made keeps the cache class almost untouched.</li>
  <li><strong>Eviction callbacks.</strong> Notifying someone on eviction turns
  the cache into a subject, which is the Observer pattern on top.</li>
</ul>
`,
  classMap: {
    nodes: [
      {
        name: 'LRUCache',
        owns: ['the capacity', 'key to node dict', 'the clock', 'hit, miss and eviction counts'],
        answers: ['is this key here', 'who has to go when I am full'],
      },
      {
        name: 'RecencyList',
        owns: ['head and tail sentinels', 'the order itself'],
        answers: ['who is least recent', 'move this node to the front'],
      },
      {
        name: 'ExpiryQueue',
        owns: ['a min heap of expiry times'],
        answers: ['which entries are due now'],
      },
      {
        name: 'Node',
        owns: ['its key, value and expiry', 'prev and next links'],
        answers: ['who is beside me'],
      },
    ],
    edges: [
      { from: 'LRUCache', to: 'RecencyList', label: 'owns 1' },
      { from: 'LRUCache', to: 'ExpiryQueue', label: 'owns 1' },
      { from: 'RecencyList', to: 'Node', label: 'links n' },
      { from: 'ExpiryQueue', to: 'Node', label: 'orders by expiry' },
    ],
    flows: {
      get: ['LRUCache', 'RecencyList', 'Node'],
      put: ['LRUCache', 'RecencyList', 'Node'],
      keys: ['LRUCache', 'RecencyList'],
      tick: ['LRUCache', 'ExpiryQueue', 'Node'],
    },
  },
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./lru-cache.tests.json').then((module) => module.default as TestCase[]),
}
