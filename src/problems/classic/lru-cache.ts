import type { Problem, TestCase } from '../types'
import referencePython from './lru-cache.reference.py?raw'
import runnerPython from './lru-cache.runner.py?raw'
import starterPython from './lru-cache.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement a cache that holds at most <code>capacity</code> entries. When a new entry does not fit, it evicts the least recently used entry.</p>

<p>Implement the following class:</p>

<pre><code>class LRUCache:
    def __init__(self, capacity)
    def get(self, key) -&gt; int
    def put(self, key, value) -&gt; None
    def size(self) -&gt; int
    def keys(self) -&gt; list[str]
    def stats(self) -&gt; dict[str, int]</code></pre>

<p>The starter also includes a <code>Node</code> class with <code>key</code>, <code>value</code>, <code>prev</code> and <code>next</code> fields, for a doubly linked list. The tests never call it.</p>

<h3>Recency</h3>
<ul>
  <li>A key becomes the most recently used when <code>get</code> finds it or when <code>put</code> writes it.</li>
  <li>A <code>get</code> that misses does not change the order.</li>
  <li><code>size</code>, <code>keys</code> and <code>stats</code> do not change the order.</li>
</ul>

<h3>Counters</h3>
<ul>
  <li>The cache keeps three counters: hits, misses and evictions. All start at 0 and are never reset.</li>
  <li>A <code>get</code> that finds its key adds 1 to hits. A <code>get</code> that does not adds 1 to misses.</li>
  <li><code>put</code> never changes hits or misses.</li>
  <li>Each entry removed to make room adds 1 to evictions.</li>
</ul>

<h3>LRUCache(capacity)</h3>
<p>Create an empty cache that holds at most <code>capacity</code> entries.</p>
<p>Requirements:</p>
<ul>
  <li><code>capacity</code> can be 0. A cache of capacity 0 never stores anything.</li>
</ul>

<h3>LRUCache.get(key)</h3>
<p>Return the value stored for <code>key</code>, or <code>-1</code> if the key is not in the cache.</p>
<p>Requirements:</p>
<ul>
  <li>On a hit, <code>key</code> becomes the most recently used and hits goes up by 1.</li>
  <li>On a miss, misses goes up by 1.</li>
  <li>A stored value of <code>0</code> is a hit and returns <code>0</code>.</li>
</ul>

<h3>LRUCache.put(key, value)</h3>
<p>Store <code>value</code> for <code>key</code>.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>key</code> is already in the cache, replace its value and make it the most recently used. Nothing is evicted.</li>
  <li>If <code>key</code> is new and the cache holds <code>capacity</code> entries, first remove the least recently used entry and add 1 to evictions.</li>
  <li>Then insert the new entry as the most recently used.</li>
  <li>If <code>capacity</code> is 0, store nothing and do not count an eviction.</li>
</ul>

<h3>LRUCache.size(), LRUCache.keys(), LRUCache.stats()</h3>
<ul>
  <li><code>size()</code> returns the number of entries held.</li>
  <li><code>keys()</code> returns every key held, from most recently used to least recently used. An empty cache returns <code>[]</code>.</li>
  <li><code>stats()</code> returns <code>{'hits': h, 'misses': m, 'evictions': e}</code> with exactly these three keys.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>capacity</code> is an integer, 0 or more, up to 30000.</li>
  <li>Keys are non-empty strings. Values are integers.</li>
  <li><code>get</code> and <code>put</code> must run in O(1) average time. <code>size</code> and <code>stats</code> run in O(1). <code>keys</code> runs in O(n) for n entries held.</li>
</ul>

<h3>Important</h3>
<p>The tests check the return value of every <code>get</code>, <code>keys</code>, <code>size</code> and <code>stats</code> call. Three scale cases run tens of thousands of <code>get</code> and <code>put</code> calls under a time limit.</p>
<p>Finding the least recently used key by scanning all keys, or keeping the order in a Python list and removing from its middle, makes <code>get</code> and <code>put</code> O(n) per call.</p>

<h3>Example</h3>
<pre><code>cache = LRUCache(2)
cache.put('a', 1)
cache.get('a')  # 1
cache.keys()    # ['a']
cache.size()    # 1
cache.stats()   # {'hits': 1, 'misses': 0, 'evictions': 0}</code></pre>
`

export const lruCache: Problem = {
  slug: 'lru-cache',
  title: 'LRU Cache',
  difficulty: 'Medium',
  companies: ['hubspot'],
  budgetMinutes: 35,
  category: 'classic',
  group: 'modelling',
  topics: ['Data structures', 'Linked list', 'Caching'],
  oopFocus: [
    'Separate the data structure from the policy that uses it',
    'Sentinel nodes to erase edge cases',
    'Keep an invariant across two parallel structures',
  ],
  summary:
    'Build an LRU cache with constant time reads and writes. Pull the recency list into its own class so pointer handling never leaks out.',
  description,
  levels: [],
  hints: [
    'Use sentinel nodes at both ends. Then insert and remove never need to check for an empty list or for being at an end.',
    'Let the list class handle only pointer wiring and the cache class handle only policy. Mixing the two is where this problem goes wrong.',
    'After unlinking a node, delete the matching key from the dict. The two structures must always agree.',
    'Handle capacity zero at the top of put, before any eviction logic runs.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Does a read count as a use?</strong> Yes. A successful get moves the key to the front, which is what makes it LRU rather than FIFO.</li>
  <li><strong>Does overwriting an existing key count as a use?</strong> Yes, and it must not evict anything.</li>
  <li><strong>Does put count as a hit or a miss?</strong> Neither. Ask this, because it is the one counting rule people get wrong.</li>
  <li><strong>What does a missing key return?</strong> Minus one here. In production you would want a sentinel that cannot collide with a real value.</li>
  <li><strong>What if capacity is zero?</strong> The cache holds nothing, put does nothing, and evictions stay at zero. Never assume capacity is positive.</li>
  <li><strong>What order does keys return?</strong> Most recent first, which means the list order is observable and cannot be an implementation detail.</li>
</ul>

<h3>What kind of problem is this</h3>
<ul>
  <li>Everyone knows the answer is a dict plus a doubly linked list. What this problem actually tests is whether you keep those two things apart.</li>
  <li>The requirement that forces the design is constant time on all three operations: find a key, move it to the front, drop the back. A dict gives the first, a linked list gives the other two, and neither gives all three alone.</li>
  <li>Seen as a design question rather than a data structure question, it is a policy sitting on top of a structure. The structure is a recency list. The policy is least recently used. Swapping the policy should not touch the structure.</li>
</ul>

<h3>Entities and who owns what</h3>
<table>
  <tr><th>Class</th><th>Owns</th><th>Answers</th></tr>
  <tr><td>Node</td><td>key, value, two neighbours</td><td>nothing. It is a record, and it knows nobody but its neighbours</td></tr>
  <tr><td>RecencyList</td><td>two sentinels and all pointer wiring</td><td>push front, unlink, move to front, pop back</td></tr>
  <tr><td>LRUCache</td><td>the key to node map, capacity, counters</td><td>is this key here, which entry goes when full</td></tr>
</table>
<p>Why the recency list gets its own class: pointer wiring is where the bugs live, and it has nothing to do with the idea of a cache. Once it sits in its own class you can read the cache without thinking about pointers, and the reverse too. The cache class then holds three ideas: look up the dict, move to the front, drop the back.</p>

<h3>The thinking process, in order</h3>
<ol>
  <li>State the requirement that rules out the easy answers: O(1) for lookup, for reorder, and for eviction.</li>
  <li>Pick the two structures and say which requirement each one satisfies.</li>
  <li>Add sentinels at both ends before writing a single pointer line. They delete every empty list and single element special case.</li>
  <li>Write unlink and push front, then define move to front as one in terms of the other. Do not write move to front directly.</li>
  <li>Now write the cache. Every method should read as dictionary work plus one call into the list.</li>
  <li>Walk the invariant last: the list length always equals the dict size.</li>
</ol>

<h3>The invariant to protect</h3>
<ul>
  <li>The number of nodes in the list always equals the number of keys in the dict.</li>
  <li>Every annoying bug in this problem comes from one side changing while the other did not.</li>
  <li>The defense is exactly one insertion site and exactly one removal site. In the reference those are the tail of <code>put</code> and the body of <code>_evict</code>, and nothing else touches both structures.</li>
</ul>

<h3>The code that carries the idea</h3>
<pre><code>def put(self, key, value):
    node = self._nodes.get(key)
    if node is not None:                 # update path: never evicts
        node.value = value
        self._order.move_to_front(node)
        return
    if self.capacity &lt;= 0:
        return
    if len(self._nodes) &gt;= self.capacity:
        self._evict()                    # the only removal site
    node = Node(key, value)
    self._nodes[key] = node              # the only insertion site
    self._order.push_front(node)</code></pre>
<ul>
  <li>The early return on the update path is what stops an overwrite from silently evicting an unrelated entry.</li>
  <li>The capacity zero guard sits before the eviction check, otherwise a zero capacity cache tries to evict from an empty list on every put.</li>
  <li><code>_evict</code> pops the back and deletes the dict key in the same three lines, which is how the invariant is kept.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>get</code> and <code>put</code>: O(1). A dict lookup plus a fixed number of pointer assignments.</li>
  <li><code>size</code> and <code>stats</code>: O(1).</li>
  <li><code>keys</code>: O(n), because it walks the list. That is a reporting method, not an operation.</li>
  <li>Memory: O(capacity) nodes, each holding a key, a value and two pointers.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Overwriting an existing key but still running the eviction path, which silently loses an unrelated entry.</li>
  <li>Dropping the back node without removing its dict key, so a later get returns a node that has left the list.</li>
  <li>Counting a put as a hit or a miss. The spec says it is neither.</li>
  <li>Handling the empty list and the single element list by hand instead of adding sentinels, which multiplies the pointer cases by four.</li>
  <li>Forgetting the capacity zero case, which usually shows up as an exception rather than a wrong answer.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Why not OrderedDict.</strong> It is the right production answer in Python and it hides the exact structure the interview is asking about. Say both.</li>
  <li><strong>Thread safety.</strong> Every operation mutates the list, so a plain lock serialises the whole cache. Sharding by key hash is the usual next step.</li>
  <li><strong>TTL.</strong> Adding an expiry per entry means a get can miss on a key that is still linked, and now the invariant needs a lazy cleanup rule.</li>
  <li><strong>LFU.</strong> Ask what changes. The dict stays, the recency list becomes a frequency structure, and the split you already made is what keeps the cache class almost untouched.</li>
  <li><strong>Eviction callbacks.</strong> Notifying on eviction turns the cache into a subject, which is Observer arriving on top.</li>
</ul>
`,
  classMap: {
    nodes: [
      {
        name: 'LRUCache',
        owns: ['the capacity', 'key to node dict', 'hit, miss and eviction counts'],
        answers: ['is this key here', 'who has to go when I am full'],
      },
      {
        name: 'RecencyList',
        owns: ['head and tail sentinels', 'the order itself'],
        answers: ['who is least recent', 'move this node to the front'],
      },
      {
        name: 'Node',
        owns: ['its key and value', 'prev and next links'],
        answers: ['who is beside me'],
      },
    ],
    edges: [
      { from: 'LRUCache', to: 'RecencyList', label: 'owns 1' },
      { from: 'RecencyList', to: 'Node', label: 'links n' },
    ],
    flows: {
      get: ['LRUCache', 'RecencyList', 'Node'],
      put: ['LRUCache', 'RecencyList', 'Node'],
      keys: ['LRUCache', 'RecencyList'],
    },
  },
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./lru-cache.tests.json').then((module) => module.default as TestCase[]),
}
