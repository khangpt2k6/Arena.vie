import type { Problem, TestCase } from '../types'
import referenceJavaScript from './servicenow-js-type-census.reference.js?raw'
import runnerJavaScript from './servicenow-js-type-census.runner.js?raw'
import starterJavaScript from './servicenow-js-type-census.starter.js?raw'

const description = `
<h3>Objective</h3>
<p>You get an array that can hold arrays inside arrays, to any depth, mixed
with every kind of JavaScript value. Flatten it, then count what is in it,
grouped by what <code>typeof</code> says each value is. This problem is
JavaScript only.</p>

<h3>Rules for every level</h3>
<ul>
  <li>Only arrays are opened. A string, an object (even one holding an array), a function or a symbol is one value.</li>
  <li>Do not change the input. The judge compares it before and after each call.</li>
  <li><code>Array.prototype.flat</code> and <code>flatMap</code> throw while your functions run. Write the flattening yourself.</li>
  <li>No libraries. Inputs have at most 30,000 values and at most 1,500 levels of nesting.</li>
</ul>
`

const source = `
<p>A ServiceNow Software Engineer (IC2) candidate wrote up their hiring
manager round on
<a href="https://leetcode.com/discuss/post/6833995/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
in June 2025. The task was a function that deep flattens an array, groups the
elements by their JavaScript <code>typeof</code>, and counts how often each
unique value appears within its type. The follow-ups were about
<code>typeof null</code>, turning Symbols into strings, and keeping the raw
values with a <code>Map</code>. Levels 1 and 2 are the task, and level 3 is
those follow-ups. The exact signatures and output shapes are this site's
own.</p>
<p>ServiceNow interviews lean on JavaScript more than most: its platform is
scripted in JavaScript, a 2024 candidate on
<a href="https://www.reddit.com/r/leetcode/comments/1cojfwr/" target="_blank" rel="noreferrer">Reddit</a>
was surprised by "hardcore JavaScript" in round 2, and
<a href="https://prachub.com/resources/servicenow-swe-intern-interview-2027-coding-technical-screen-and-timeline" target="_blank" rel="noreferrer">PracHub's 2027 intern article</a>
reports JavaScript questions in a later intern round.</p>
`

export const servicenowJsTypeCensus: Problem = {
  slug: 'servicenow-js-type-census',
  title: 'Flatten, Then Count by typeof',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['servicenow'],
  category: 'javascript',
  group: 'javascript',
  topics: ['JavaScript', 'Recursion', 'typeof', 'Map'],
  oopFocus: [
    'Open only what Array.isArray says is an array, and treat everything else as a value',
    'Know which values typeof surprises you on: null, NaN, -0, bigint and symbols',
    'Reach for a Map when the keys must stay the values themselves',
  ],
  summary:
    'Deep flatten a nested array without flat(), count every value under its typeof, then fix what plain object keys get wrong: null, Symbols and objects that only look the same.',
  source,
  description,
  functional: true,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Deep flatten',
      goal: 'Recursion over nested arrays',
      description: 'Every value inside the nested arrays, in order, in one array.',
      statement: `
<p>Implement <code>flattenDeep(arr)</code>. Return a new array with every
value inside <code>arr</code> and inside all of its nested arrays, in the
order they appear.</p>
<ul>
  <li>Empty arrays add nothing.</li>
  <li>The same array can appear more than once. Each appearance adds its values again.</li>
  <li><code>null</code>, <code>undefined</code> and <code>NaN</code> are values like any other: keep them.</li>
</ul>
<h3>Example</h3>
<pre><code>flattenDeep([1, [2, [3, [4]], 5], [[6]]])
// [1, 2, 3, 4, 5, 6]
flattenDeep(['ab', [null, [undefined]], { list: [1, 2] }, [[], [[]]]])
// ['ab', null, undefined, { list: [1, 2] }]</code></pre>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Count by typeof',
      goal: 'Group by type, count by value',
      description: 'A plain object of counts: type, then value as a string, then how many.',
      statement: `
<p>Implement <code>countByType(arr)</code>. Flatten <code>arr</code>, then
count every value under the type <code>typeof</code> gives it. Return a
plain object whose keys are the type names, and whose values are plain
objects that map each value, written as <code>String(value)</code>, to how
many times it appears.</p>
<ul>
  <li>Use exactly what <code>typeof</code> returns, so <code>null</code> counts as an <code>'object'</code>.</li>
  <li>Values with the same string under one type count together.</li>
  <li>Key order does not matter. The judge sorts the keys before it prints them.</li>
</ul>
<h3>Example</h3>
<pre><code>countByType([1, [2, '2', [1, true]], 'a'])
// { number: { 1: 2, 2: 1 }, string: { 2: 1, a: 1 }, boolean: { true: 1 } }
countByType([null, {}, [{ id: 1 }], undefined])
// { object: { null: 1, '[object Object]': 2 }, undefined: { undefined: 1 } }</code></pre>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'The follow-ups',
      goal: 'A Map keeps the values themselves',
      description: 'null as its own type, symbols kept, and every value kept as itself.',
      statement: `
<p>The interviewer's follow-ups: <code>null</code> is not an object, the
string keys lose information, and a symbol does not survive being used as
an object key. Implement <code>countByTypeExact(arr)</code>, which returns a
<code>Map</code> from type name to a <code>Map</code> from each value, kept as
itself, to its count.</p>
<ul>
  <li><code>null</code> gets its own type, <code>'null'</code>. Every other value uses <code>typeof</code>.</li>
  <li>Two values are the same entry only when a <code>Map</code> treats them as the same key. So <code>NaN</code> matches <code>NaN</code>, <code>0</code> matches <code>-0</code>, and two different objects, or two different symbols, are two entries even when they look alike.</li>
  <li>Types and values appear in the order they are first seen in the flattened array.</li>
</ul>
<h3>Example</h3>
<pre><code>countByTypeExact([1, '1', null, [null, 1, [NaN, NaN]]])
// Map {
//   'number' =&gt; Map { 1 =&gt; 2, NaN =&gt; 2 },
//   'string' =&gt; Map { '1' =&gt; 1 },
//   'null'   =&gt; Map { null =&gt; 2 },
// }
const a = { id: 1 }
countByTypeExact([a, [a, { id: 1 }]])
// Map { 'object' =&gt; Map { a =&gt; 2, { id: 1 } =&gt; 1 } }</code></pre>
`,
    },
  ],
  hints: [
    'Level 1: write a helper that walks one array. For each item, call the helper again when Array.isArray(item) is true, and push the item otherwise. Push into one output array that the helper closes over.',
    'Do not use typeof item === "object" to decide what to open: that is true for plain objects and for null too.',
    'Level 2: for each flattened value, let type = typeof value and key = String(value). Create the inner object the first time a type shows up, then add one to its key.',
    'String(-0) is "0" and String(NaN) is "NaN", so those land together on their own. Objects all become "[object Object]", which is exactly the information level 3 asks you to keep.',
    'Level 3: swap both levels for Map. Map keys use SameValueZero, so NaN finds NaN, -0 and 0 meet, and objects and symbols are matched by identity. Check value === null before typeof.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What counts as nested?</strong> Arrays only. An object holding an array is one value, and a string is not split into letters.</li>
  <li><strong>Can I change the input?</strong> No. A stack built by popping from the input, or a splice in place, changes the caller's array.</li>
  <li><strong>How deep can it go?</strong> Here 1,500 levels, which plain recursion handles. Ask, because a much deeper input needs an explicit stack.</li>
  <li><strong>What does typeof say about null?</strong> <code>'object'</code>, a bug from the first version of JavaScript that can never be fixed. Say it before the interviewer asks.</li>
</ul>

<h3>Level 1: recursion over arrays</h3>
<pre><code>function flattenDeep(arr) {
  const out = []
  const walk = (items) =&gt; {
    for (const item of items) {
      if (Array.isArray(item)) walk(item)
      else out.push(item)
    }
  }
  walk(arr)
  return out
}</code></pre>
<p>One output array, filled in order, so the cost is O(total values) with no
copying of partial results. A version that returns
<code>[].concat(...items.map(flattenDeep))</code> works too, but it builds a
new array at every level. <code>Array.isArray</code> is the right test:
<code>instanceof Array</code> fails for arrays from another realm, such as an
iframe.</p>

<h3>Level 2: object keys are strings</h3>
<pre><code>function countByType(arr) {
  const counts = {}
  for (const value of flattenDeep(arr)) {
    const type = typeof value
    if (!(type in counts)) counts[type] = {}
    const key = String(value)
    counts[type][key] = (counts[type][key] ?? 0) + 1
  }
  return counts
}</code></pre>
<p>Writing <code>String(value)</code> on purpose matters for the follow-up.
An object key is always a string or a symbol, so
<code>counts[type][value]</code> would turn values into strings anyway, except
a symbol, which would become a symbol key that <code>Object.keys</code> and
<code>JSON.stringify</code> both skip. Template literals and <code>+ ''</code>
throw on a symbol, while <code>String(symbol)</code> works.</p>

<h3>Level 3: a Map of Maps</h3>
<pre><code>function countByTypeExact(arr) {
  const counts = new Map()
  for (const value of flattenDeep(arr)) {
    const type = value === null ? 'null' : typeof value
    if (!counts.has(type)) counts.set(type, new Map())
    const inner = counts.get(type)
    inner.set(value, (inner.get(value) ?? 0) + 1)
  }
  return counts
}</code></pre>
<ul>
  <li><code>value === null</code> comes first, because <code>typeof null</code> is <code>'object'</code>.</li>
  <li>A <code>Map</code> compares keys with SameValueZero: like <code>===</code>, except that <code>NaN</code> equals <code>NaN</code>. So <code>-0</code> and <code>0</code> are one key, and objects and symbols are matched by identity.</li>
  <li>A <code>Map</code> keeps insertion order, which gives the first-seen order for free.</li>
</ul>

<h3>Complexity</h3>
<p>Every level is O(n) time and space for n values in the input, nested
arrays included. Map and object lookups are O(1) on average.</p>

<h3>Common traps</h3>
<ul>
  <li>Opening anything <code>typeof</code> calls an object, which opens plain objects and crashes on <code>null</code>.</li>
  <li><code>arr.toString().split(',')</code> or a JSON round trip: both lose the types, and JSON turns <code>undefined</code> into <code>null</code>.</li>
  <li>Using the value as an object key without <code>String()</code>, so symbols vanish from the result.</li>
  <li>Level 3: an object with string keys again, so <code>{ id: 1 }</code> and another <code>{ id: 1 }</code> merge, and the number 1 and the string "1" can collide if the type is dropped.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Flatten to a given depth</strong>, the way <code>flat(depth)</code> works: pass the depth left down the recursion.</li>
  <li><strong>No recursion:</strong> an explicit stack of iterators, so a nesting of a million levels cannot overflow the call stack.</li>
  <li><strong>Cycles:</strong> an array that contains itself loops forever. Keep a set of arrays on the current path.</li>
  <li><strong>Holes:</strong> <code>[1, , 3]</code>. <code>for..of</code> yields <code>undefined</code> for the hole, while <code>forEach</code> and <code>flat</code> skip it. Ask which one they want.</li>
</ul>
`,
  starter: { javascript: starterJavaScript },
  runner: { javascript: runnerJavaScript },
  reference: { javascript: referenceJavaScript },
  loadTests: () =>
    import('./servicenow-js-type-census.tests.json').then((module) => module.default as TestCase[]),
}
