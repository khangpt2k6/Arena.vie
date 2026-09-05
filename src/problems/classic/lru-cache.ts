import type { Problem, TestCase } from '../types'
import cases from './lru-cache.tests.json'
import referencePython from './lru-cache.reference.py?raw'
import runnerPython from './lru-cache.runner.py?raw'
import starterPython from './lru-cache.starter.py?raw'

const description = `
<p>Implement a cache that evicts the least recently used entry. Every operation has to run in constant time, so this is not really an algorithms problem, it is a question of drawing the class boundaries in the right place.</p>

<h3>Interface to implement</h3>
<ul>
  <li><code>LRUCache(capacity)</code> creates a cache with the given capacity. Capacity may be 0.</li>
  <li><code>get(key)</code> returns the value and marks the key as most recently used. Missing keys return <code>-1</code>.</li>
  <li><code>put(key, value)</code> stores the value and marks it most recently used. An existing key is updated. A new key on a full cache evicts the least recently used entry first.</li>
  <li><code>size()</code> returns how many keys are held.</li>
  <li><code>keys()</code> returns the keys from most recently used to least recently used.</li>
  <li><code>stats()</code> returns a dict with the keys <code>hits</code>, <code>misses</code> and <code>evictions</code>.</li>
</ul>

<h3>Counting rules</h3>
<ul>
  <li>Every <code>get</code> that finds something increments <code>hits</code>. Every one that does not increments <code>misses</code>.</li>
  <li><code>put</code> never touches <code>hits</code> or <code>misses</code>.</li>
  <li>Every eviction caused by a full cache increments <code>evictions</code>.</li>
</ul>

<h3>Capacity zero</h3>
<p>The cache holds nothing. <code>put</code> does nothing, <code>get</code> always returns <code>-1</code> and counts as a miss, and <code>evictions</code> stays at 0.</p>
`

export const lruCache: Problem = {
  slug: 'lru-cache',
  title: 'LRU Cache',
  difficulty: 'Medium',
  category: 'classic',
  topics: ['Data structures', 'Linked list', 'Caching'],
  oopFocus: [
    'Separate the data structure from the policy that uses it',
    'Sentinel nodes to erase edge cases',
    'Keep an invariant across two parallel structures',
  ],
  summary:
    'Build a constant time LRU cache. Pull the recency list into its own class so pointer handling never leaks out.',
  description,
  levels: [
    {
      level: 1,
      title: 'Read, write and evict',
      goal: 'The main cache flow',
      description:
        'Implement the doubly linked list and the key to node map. Reading a key has to move it to the front, and inserting into a full cache has to drop the node at the back.',
    },
    {
      level: 2,
      title: 'Edge cases',
      goal: 'Overwrite, capacity one, capacity zero',
      description:
        'Overwriting an existing key must not change the element count. Capacity zero must hold nothing and must not raise.',
    },
    {
      level: 3,
      title: 'Statistics',
      goal: 'Count hits, misses and evictions',
      description:
        'Add the three counters. They have to match the definitions exactly, in particular that put never counts as a hit or a miss.',
    },
  ],
  hints: [
    'Use sentinel nodes at both ends. Then insert and remove never need to check for an empty list or for being at an end.',
    'Let the list class handle only pointer wiring and the cache class handle only policy. Mixing the two is where this problem goes wrong.',
    'After unlinking a node, delete the matching key from the dict. The two structures must always agree.',
    'Handle capacity zero at the top of put, before any eviction logic runs.',
  ],
  editorial: `
<p>Everyone knows the answer is a dict plus a doubly linked list. What this problem actually tests is whether you keep those two things apart.</p>
<h3>Why the recency list gets its own class</h3>
<p>Pointer wiring is where the bugs live, and it has nothing to do with the idea of a cache. Once it sits in its own class you can read the cache class without thinking about pointers, and the reverse too. The cache class then holds three ideas: look up the dict, move to the front, drop the back.</p>
<h3>The invariant to protect</h3>
<p>The number of nodes in the list always equals the number of keys in the dict. Every annoying bug in this problem comes from one side changing while the other did not. The best defense is exactly one insertion site and exactly one removal site.</p>
<h3>Common traps</h3>
<ul>
  <li>Overwriting an existing key but still running the eviction path, which silently loses an unrelated entry.</li>
  <li>Dropping the back node without removing its dict key, so a later get returns a node that has left the list.</li>
  <li>Counting a put as a hit or a miss. The spec says it is neither.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
