import type { Problem, TestCase } from '../types'
import referencePython from './lru-eviction.reference.py?raw'
import runnerPython from './lru-eviction.runner.py?raw'
import starterPython from './lru-eviction.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>The editor holds a complete least recently used (LRU) cache. It runs, but it
has three bugs. Fix all three and name them in the <code>BUGS</code> list.</p>

<p>The cache has the following class:</p>

<pre><code>class LRUCache:
    def __init__(self, capacity)
    def get(self, key) -&gt; int
    def put(self, key, value) -&gt; None
    def size(self) -&gt; int
    def keys(self) -&gt; list[str]
    def stats(self) -&gt; dict</code></pre>

<p>The file also defines <code>Node</code> and <code>RecencyList</code>, which
<code>LRUCache</code> uses to keep its keys in recency order. A <code>BUGS</code>
entry can name a method of any class in the file.</p>

<h3>Recency order</h3>
<p>The cache orders its keys from most recently used to least recently used.</p>
<p>A key becomes the most recently used key when <code>put</code> stores it and
when <code>get</code> finds it. A <code>get</code> that misses does not change the
order.</p>

<h3>LRUCache.get(key)</h3>
<p>Return the value stored for <code>key</code>, or <code>-1</code> if the key is
not in the cache.</p>
<p>Requirements:</p>
<ul>
  <li>A hit makes <code>key</code> the most recently used key and adds 1 to <code>hits</code>.</li>
  <li>A miss adds 1 to <code>misses</code>.</li>
</ul>

<h3>LRUCache.put(key, value)</h3>
<p>Store <code>value</code> under <code>key</code>. Return nothing.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>key</code> is already in the cache, replace its value and make it the most recently used key. Nothing is evicted.</li>
  <li>If the capacity is <code>0</code>, store nothing.</li>
  <li>If the cache is full, first evict the least recently used key and add 1 to <code>evictions</code>.</li>
  <li>Then store <code>key</code> as the most recently used key.</li>
</ul>

<h3>LRUCache.size(), LRUCache.keys(), LRUCache.stats()</h3>
<ul>
  <li><code>size()</code> returns the number of keys in the cache.</li>
  <li><code>keys()</code> returns every key in the cache, most recently used first.</li>
  <li><code>stats()</code> returns <code>{"hits": int, "misses": int, "evictions": int}</code>, counted since the cache was created.</li>
</ul>

<h3>BUGS list</h3>
<p>Fill in the <code>BUGS</code> list at the top of the file, one entry per bug.
Each entry is a tuple of the method name and one line on the root cause. Methods
are written <code>Class.method</code>.</p>

<pre><code>BUGS = [
    ('LRUCache.put', 'one line on why this was wrong'),
]</code></pre>

<p>The <code>Declare</code> test prints <code>bug &lt;name&gt;</code> for each entry,
sorted by name. The names are judged. The reasons are not compared.</p>

<h3>Constraints</h3>
<ul>
  <li><code>capacity</code> is an int, <code>0</code> or greater.</li>
  <li><code>key</code> is a string with no spaces. <code>value</code> is an int.</li>
</ul>

<h3>Important</h3>
<p>The tests check the value returned by every <code>get</code>,
<code>size</code>, <code>keys</code> and <code>stats</code> call.</p>
<p>Some tests already pass on the starter. They must still pass after the fix.</p>
<p>Some failing tests are caused by two bugs at once. Fixing one of those bugs
leaves such a test failing until the other one is fixed too.</p>
<p>Change only the methods that hold a bug. A rewrite of the classes is reported
as a rewrite, not a fix.</p>

<h3>Example</h3>
<pre><code>cache = LRUCache(2)
cache.put("a", 1)
cache.put("b", 2)
cache.keys()      # ["b", "a"]
cache.size()      # 2
cache.get("a")    # 1
cache.stats()     # {"hits": 1, "misses": 0, "evictions": 0}</code></pre>
`

export const debugLruEviction: Problem = {
  slug: 'debug-lru-eviction',
  title: 'Debug: LRU Eviction',
  difficulty: 'Medium',
  budgetMinutes: 30,
  category: 'debug',
  group: 'debugging',
  topics: ['Debugging', 'Linked list', 'Cache'],
  oopFocus: [
    'Reading a design you did not write before changing it',
    'Telling a symptom apart from its root cause',
    'Making a change small enough that it cannot break the tests that already pass',
  ],
  summary: 'A complete LRU cache with three bugs in it. Find them, fix them, and name them.',
  description,
  levels: [],
  hints: [
    'Start with the tests that already pass. They tell you which paths are sound, which narrows where a bug can be hiding.',
    'Two of the three bugs only show up once something gets evicted. What has to be true about the list for pop_back to pick the right node?',
    'The list is doubly linked, so every edit has two pointers to repair. Read unlink and count how many it repairs.',
    'A read is a use. Ask what get changes about recency order, then check whether it changes anything at all.',
    'What should a cache with capacity 0 do with a put? Read the guard that is supposed to answer that.',
  ],
  editorial: `
<p>Three bugs, one per layer of the design.</p>

<h3>RecencyList.unlink</h3>
<p>A doubly linked list has two pointers into every node, and unlink only
repaired the forward one. Nothing breaks immediately, because walking the list
forward still produces the right order, which is why <code>keys()</code> keeps
looking correct. What breaks is <code>tail.prev</code>: it goes on naming a node
that has already been detached, so <code>pop_back</code> hands back the wrong
node and the cache evicts a key that was just used.</p>

<h3>LRUCache.get</h3>
<p>A read is a use. Without the promotion the recency order is really insertion
order, so the cache evicts correctly right up until the first read, and then
quietly starts evicting the most useful key it holds.</p>

<h3>LRUCache.put</h3>
<p>The degenerate case. A cache with capacity 0 holds nothing, and
<code>capacity &lt; 0</code> lets exactly one key through before the eviction
path starts running. This is the bug that nothing but a dedicated test finds.</p>

<h3>Why fixing one changed nothing</h3>
<p>get promotes by unlinking, so the promotion bug and the pointer bug share a
path. Fix the promotion alone and the eviction tests stay exactly as red, which
reads as though the fix was wrong. It was not: it was masked. This is the whole
argument for changing one thing at a time and re-reading the failure instead of
stacking a second guess on top of the first.</p>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./lru-eviction.tests.json').then((module) => module.default as TestCase[]),
}
