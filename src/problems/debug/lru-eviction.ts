import type { Problem, TestCase } from '../types'
import referencePython from './lru-eviction.reference.py?raw'
import runnerPython from './lru-eviction.runner.py?raw'
import starterPython from './lru-eviction.starter.py?raw'

const description = `
<p>This editor already holds a complete LRU cache. It runs, and it is wrong.</p>

<p>Three bugs are planted in it. Some of the tests pass right now and have to
keep passing, which is the part that makes this harder than writing the class
from scratch: the fix must not break what already works.</p>

<h3>What the cache is supposed to do</h3>
<pre><code>get(key)    -&gt; the value, or -1 when the key is absent. A read counts as use.
put(key, v) -&gt; store it. At capacity, drop the least-recently-used key first.
size()      -&gt; how many keys are held.
keys()      -&gt; every key held, most recently used first.
stats()     -&gt; {"hits": int, "misses": int, "evictions": int}</code></pre>

<h3>Also name them</h3>
<p>Fixing the code is half of it. Fill in the <code>BUGS</code> list at the top
of the file, one entry per bug, as a tuple of the function name and one line on
the root cause. Methods are written <code>Class.method</code>. The
<code>Declare</code> test reads that list back, and the names are judged.</p>

<pre><code>BUGS = [
    ('LRUCache.put', 'one line on why this was wrong'),
]</code></pre>

<p class="note">The reasons are never compared against anything. They are there
because naming a bug is the thing a debugging round is actually asking for.</p>

<h3>One bug hides another</h3>
<p>These three do not fail independently. Fixing one can leave a test just as
red as it was, because a second bug was masking it. Reproduce, change one
thing, and re-read the failure rather than stacking guesses.</p>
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
