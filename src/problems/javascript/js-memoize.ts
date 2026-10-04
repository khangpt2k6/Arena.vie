import type { Problem, TestCase } from '../types'
import referenceJavaScript from './js-memoize.reference.js?raw'
import runnerJavaScript from './js-memoize.runner.js?raw'
import starterJavaScript from './js-memoize.starter.js?raw'

const description = `
<h3>Objective</h3>
<p>Write <code>memoize(fn)</code>: a wrapper that remembers what <code>fn</code>
returned for each set of arguments, so a repeated call returns the remembered
result without running <code>fn</code> again. Then make it correct for every
kind of argument, and then make its memory bounded. This is a JavaScript round,
so it ships in JavaScript only.</p>

<h3>How HubSpot asks this</h3>
<p>HubSpot's prep page says the JavaScript session is about the depths of the
language, core functions rather than a framework. Frontend candidates in 2025
listed memoization next to closures and the prototype as the topics of a round
of about twenty small prompts, and an earlier candidate was asked, in those
words, to "create a memoisation method for caching". The first answer takes a
minute. The interviewer then asks "edge cases?" and "efficiency?" until the
cache key and the cache size are both right. LeetCode 2623, Memoize, is the
first level of this problem.</p>

<h3>How the judge counts</h3>
<ul>
  <li>The judge memoizes functions of its own. Each one counts how many times it really ran.</li>
  <li>Every call line prints the result and then <code>calls=N</code>: how many times the wrapped function has run since the <code>Memo</code> line that wrapped it. A call that came from the cache leaves <code>N</code> where it was.</li>
  <li>Results print with <code>JSON.stringify</code> for strings and objects, and as <code>String(value)</code> otherwise, so <code>undefined</code> shows as <code>undefined</code>.</li>
  <li>Every function the judge wraps is pure: the same arguments always give the same result.</li>
</ul>
`

export const jsMemoize: Problem = {
  slug: 'js-memoize',
  title: 'memoize(fn)',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['hubspot'],
  category: 'javascript',
  group: 'javascript',
  topics: ['JavaScript', 'Closures', 'Higher-order functions', 'Caching', 'LRU'],
  oopFocus: [
    'Keep private state in a closure that only the returned function can reach',
    'Build a cache key that cannot collide, and know why JSON.stringify is not one',
    'Pass this through a wrapper with apply',
    "Bound a cache with LRU eviction using a Map's insertion order",
  ],
  summary:
    'Memoize a function of numbers, then key correctly on any argument and on this, then add clear() and a maxSize with least recently used eviction.',
  description,
  functional: true,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Numbers in, cached results out',
      goal: 'Keep a cache in a closure and key it on the arguments',
      description: 'Memoize a pure function whose arguments are numbers.',
      statement: `
<h3>Objective</h3>
<p>Wrap a function so that calling it again with the same arguments returns the remembered result instead of running it again.</p>

<p>This level adds:</p>

<pre><code>// JavaScript
function memoize(fn)   // returns a function</code></pre>

<h3>memoize(fn)</h3>
<p>Return a function <code>memoized</code>. Each call <code>memoized(...args)</code>:</p>
<ul>
  <li>The first time a list of arguments is seen, calls <code>fn(...args)</code>, remembers the result, and returns it.</li>
  <li>Every later call with the same arguments returns the remembered result and does not call <code>fn</code>.</li>
</ul>
<p>Requirements:</p>
<ul>
  <li>Two calls are the same when they have the same number of arguments and the arguments are equal one by one. <code>(1, 23)</code> and <code>(12, 3)</code> are different calls, and so are <code>()</code>, <code>(0)</code> and <code>(0, 0)</code>.</li>
  <li>Every result is remembered, including <code>0</code>, <code>false</code> and <code>undefined</code>.</li>
  <li>Each call to <code>memoize</code> starts with an empty cache. Two wrappers of the same function do not share results.</li>
  <li>Recursion works when <code>fn</code> calls the memoized function, the usual way to memoize Fibonacci.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li>At this level every argument is a finite number.</li>
  <li>Up to 2,000 distinct calls per wrapper. One case computes <code>fib(1000)</code> through the cache, so it only finishes in time if repeats are really skipped.</li>
</ul>

<h3>Example</h3>
<pre><code>let runs = 0
const add = memoize((a, b) =&gt; { runs += 1; return a + b })

add(1, 2)   // 3, runs is 1
add(1, 2)   // 3, runs is still 1
add(2, 1)   // 3, runs is 2: different arguments</code></pre>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'Any argument, and this',
      goal: 'Make the cache key exact for every kind of value',
      description: 'Key on any primitive, on objects by identity, and on this.',
      statement: `
<h3>Objective</h3>
<p>The interviewer asks what happens with <code>memoized(1)</code> and
<code>memoized('1')</code>, with <code>null</code> and <code>undefined</code>,
with objects, and with a memoized method shared by two objects. The arguments
can now be anything, and <code>this</code> matters.</p>

<p>The signature does not change:</p>

<pre><code>// JavaScript
function memoize(fn)   // returns a function</code></pre>

<h3>When two calls are the same</h3>
<p>Two calls are the same when they have the same <code>this</code>, the same number of arguments, and the arguments are the same one by one:</p>
<ul>
  <li>Primitives are compared the way <code>Map</code> keys are. The type matters: <code>1</code>, <code>'1'</code> and <code>true</code> are three different arguments, and so are <code>null</code>, <code>undefined</code>, <code>'null'</code> and <code>'undefined'</code>. <code>NaN</code> is the same as <code>NaN</code>.</li>
  <li>Objects and functions are compared by identity. A different object with the same fields is a different argument. The same object, even after its fields changed, is the same argument, so it gets the remembered result.</li>
  <li>An argument that is <code>undefined</code> still counts: <code>()</code> and <code>(undefined)</code> are different calls.</li>
  <li><code>this</code> is compared like an object argument. A memoized function stored on a shared prototype and called as <code>a.m(1)</code> and <code>b.m(1)</code> runs once for each object.</li>
</ul>

<h3>Calling fn</h3>
<ul>
  <li>Call <code>fn</code> with the same <code>this</code> and the same arguments the memoized function received.</li>
  <li>If <code>fn</code> throws, remember nothing and let the error reach the caller unchanged. The next call with the same arguments runs <code>fn</code> again.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li>Arguments are numbers, strings, booleans, <code>null</code>, <code>undefined</code>, <code>NaN</code> or objects. Tests never pass a symbol, a bigint or <code>-0</code>.</li>
</ul>

<h3>Important</h3>
<p>In the input, <code>"..."</code> is a string, <code>@name</code> is an object
made by an <code>Obj</code> line, and a bare <code>1</code> is a number.
<code>Method a 1</code> calls <code>a.m(1)</code>, where <code>m</code> is the
memoized function, so <code>this</code> is <code>a</code>. <code>Mutate</code>
changes fields of an object that already exists.</p>

<h3>Example</h3>
<pre><code>const kinds = memoize((...args) =&gt; args.map((a) =&gt; (a === null ? 'null' : typeof a)).join(','))
kinds(1)       // 'number', runs
kinds('1')     // 'string', runs: not the same call as kinds(1)
kinds(null)    // 'null', runs
kinds(NaN)     // 'number', runs
kinds(NaN)     // 'number', cached

const proto = { m: memoize(function (x) { return this.base + x }) }
const a = Object.create(proto); a.base = 10
const b = Object.create(proto); b.base = 20
a.m(1)         // 11
b.m(1)         // 21, not 11</code></pre>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'A bounded cache',
      goal: 'Add clear() and least recently used eviction',
      description: 'Add clear() and an optional maxSize with LRU eviction.',
      statement: `
<h3>Objective</h3>
<p>An unbounded cache is a memory leak with a nice name. The interviewer asks
how to empty it, and how to cap it so the entries that are still in use stay.</p>

<p>This level changes the signature and adds a method on the result:</p>

<pre><code>// JavaScript
function memoize(fn, options = {})   // options: { maxSize }
memoized.clear()                     // returns nothing</code></pre>

<h3>memoize(fn, { maxSize })</h3>
<ul>
  <li><code>maxSize</code> is optional. Without it the cache never evicts, exactly as before.</li>
  <li>With it, the cache holds at most <code>maxSize</code> calls. When a new result would make it hold more, the least recently used call is forgotten first.</li>
  <li>A call is used when it is stored and every time it is answered from the cache. A cache hit makes that call the most recent one, so this is LRU and not first in, first out.</li>
  <li>A call that throws is not stored, so it does not evict anything.</li>
  <li>Everything from level 2 still holds: the key, <code>this</code>, and <code>undefined</code> results, which take a slot like any other.</li>
</ul>

<h3>memoized.clear()</h3>
<p>Forget every remembered call. The memoized function keeps working, and the next call with any arguments runs <code>fn</code> again.</p>

<h3>Performance</h3>
<ul>
  <li>A call to the memoized function, hit or miss, must not take time that grows with <code>maxSize</code> or with the number of entries. Building the key from the arguments is the only part that may grow, with the number and length of the arguments.</li>
  <li>Two performance cases make 150,000 and 200,000 calls through caches of 8,000 and 20,000 entries. A cache that finds its oldest entry by scanning an array is correct and times out there.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>maxSize</code> is an integer from 1 to 100,000.</li>
</ul>

<h3>Important</h3>
<p>A <code>Memo add 2</code> line wraps <code>add</code> with <code>{ maxSize: 2 }</code>. A <code>Clear</code> line calls <code>clear()</code> and prints the count, which <code>clear</code> does not reset.</p>

<h3>Example</h3>
<pre><code>const add = memoize(countedAdd, { maxSize: 2 })
add(1, 1)   // runs     cache: (1,1)
add(2, 2)   // runs     cache: (1,1) (2,2)
add(1, 1)   // cached   cache: (2,2) (1,1)    (1,1) is now the most recent
add(3, 3)   // runs     cache: (1,1) (3,3)    (2,2) was least recently used
add(2, 2)   // runs again
add.clear()
add(3, 3)   // runs again</code></pre>
`,
    },
  ],
  hints: [
    'The cache lives in the closure: const cache = new Map() inside memoize, before the function you return. Each memoize call gets its own.',
    'Check cache.has(key), not cache.get(key). A remembered undefined, 0 or false looks exactly like a miss to a truthy check.',
    "args.join(',') makes (1, 23) and (12, 3) different, but not ('a,b') and ('a', 'b'). JSON.stringify(args) fixes that, then turns undefined, NaN and null all into null and every object into its fields.",
    'One exact key: a Map per argument position, nested like a trie, with the value stored at the end of the path. Map compares its keys by identity for objects and by SameValueZero for primitives, which is exactly the rule.',
    'Another exact key: give each object a number the first time you see it (a WeakMap from object to number), write strings with JSON.stringify and other primitives with their type in front, and join the pieces.',
    'A Map remembers insertion order. To mark an entry as recently used, delete it and set it again. The first key from map.keys() is then the least recently used one.',
  ],
  editorial: `
<p>Memoization is a closure exercise first and a hashing exercise second. The
first version is short. Everything the interviewer adds after it is about the
key: what counts as the same call.</p>

<h3>Level 1</h3>
<pre><code>function memoize(fn) {
  const cache = new Map()
  return function (...args) {
    const key = args.join(',')
    if (cache.has(key)) return cache.get(key)
    const value = fn(...args)
    cache.set(key, value)
    return value
  }
}</code></pre>
<p>With numbers only, joining with a separator is a correct key. Two traps:</p>
<ul>
  <li><strong>No separator.</strong> <code>args.join('')</code> makes <code>(1, 23)</code> and <code>(12, 3)</code> the same key.</li>
  <li><strong>A truthy check.</strong> <code>if (cache.get(key))</code> treats a remembered <code>0</code>, <code>false</code> or <code>undefined</code> as a miss and recomputes it every time.</li>
</ul>
<p>A cache declared outside <code>memoize</code>, at module level, is the third: every wrapper then shares it.</p>
<p>Each call costs O(k) to build a key from k arguments, plus an O(1) average Map lookup. Memory is O(d) for d distinct calls.</p>

<h3>Level 2</h3>
<p>Both quick keys break here. <code>join</code> turns <code>1</code> and <code>'1'</code> into the same text, and <code>('a,b')</code> into the same text as <code>('a', 'b')</code>. <code>JSON.stringify(args)</code> keeps strings quoted, but writes <code>undefined</code>, <code>NaN</code> and <code>null</code> all as <code>null</code>, and turns an object into its fields: two different objects with the same fields collide, and one object whose fields changed misses. Two exact keys are common.</p>
<ul>
  <li><strong>A trie of Maps.</strong> One Map per argument position: the first argument picks a child Map, the second picks a child of that, and the value sits at the end with a marker for "a result is stored here". <code>this</code> goes in as the first level. A <code>Map</code> already compares primitives by type and objects by identity, so the rule comes for free, and nothing is serialized.</li>
  <li><strong>An encoded key.</strong> The reference writes each piece so it cannot be confused with another: strings as JSON, other primitives as <code>type:value</code>, objects as <code>#n</code> where n comes from a <code>WeakMap</code> the first time the object is seen. The pieces joined with <code>|</code> make one string, and one flat Map holds everything. A <code>WeakMap</code> does not keep an object alive just because it was once an argument.</li>
</ul>
<p>The wrapper has to be a <code>function</code>, not an arrow, so it has its own <code>this</code>, and it has to call <code>fn.apply(this, args)</code>. Leaving <code>this</code> out of the key is the subtle bug: a memoized method on a shared prototype then answers <code>b.m(1)</code> with <code>a</code>'s result.</p>
<p>Exceptions need no code at all if the cache is written after <code>fn</code> returns: a throw skips the write.</p>

<h3>Level 3</h3>
<p>A <code>Map</code> iterates in insertion order, which makes it an LRU list for free:</p>
<pre><code>if (cache.has(key)) {
  const value = cache.get(key)
  cache.delete(key)
  cache.set(key, value)         // now the most recent
  return value
}
const value = fn.apply(this, args)
cache.set(key, value)
if (cache.size &gt; maxSize) cache.delete(cache.keys().next().value)   // the oldest</code></pre>
<p>Every operation there is O(1) on average. The common slow version keeps the order in an array and calls <code>indexOf</code> and <code>splice</code> on every hit, which is O(maxSize) per call and is what the performance cases catch. In a language without an ordered map the same structure is a hash map pointing into a doubly linked list.</p>
<p>With the trie key, eviction also has to remove the path to the evicted leaf, or the inner Maps leak. Keeping a flat Map from the encoded key avoids that.</p>
<p><code>clear()</code> is a property on the returned function. Functions are objects, so <code>memoized.clear = () =&gt; cache.clear()</code> is all it takes, and the closure means nothing else can reach the cache.</p>

<h3>Follow-ups interviewers push</h3>
<ul>
  <li><strong>Async functions.</strong> Cache the promise rather than the value, so two calls in flight share one request, and delete the entry if the promise rejects, so a failure is not remembered forever.</li>
  <li><strong>Expiry.</strong> Store a timestamp with each value and treat an old one as a miss: a TTL cache.</li>
  <li><strong>Custom keys.</strong> lodash's <code>memoize(fn, resolver)</code> lets the caller choose the key, and by default keys on the first argument only, which surprises people.</li>
  <li><strong>When not to memoize.</strong> Impure functions, functions that are already cheap, and arguments that are almost never repeated. The cache then costs memory and buys nothing.</li>
  <li><strong>Where it shows up.</strong> React's <code>useMemo</code> and <code>React.memo</code> are memoization with a cache of one, compared by identity.</li>
</ul>
`,
  starter: { javascript: starterJavaScript },
  runner: { javascript: runnerJavaScript },
  reference: { javascript: referenceJavaScript },
  loadTests: () => import('./js-memoize.tests.json').then((module) => module.default as TestCase[]),
}
