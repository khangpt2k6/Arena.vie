import type { Problem, TestCase } from '../types'
import referenceJavaScript from './js-promise-all.reference.js?raw'
import runnerJavaScript from './js-promise-all.runner.js?raw'
import starterJavaScript from './js-promise-all.starter.js?raw'

const description = `
<h3>Objective</h3>
<p>Rebuild the promise combinators from plain promises, then use what you
learned to run async work with a concurrency limit. The requirements come in
three levels, and each level adds functions.</p>

<h3>How HubSpot asks this</h3>
<p>HubSpot's own prep page says the JavaScript session tests the depths of
the language with core functions, not frameworks. Frontend candidates in 2025
listed "a little async" among the topics, inside a session of about twenty
short prompts that each got "edge cases?" and "efficiency?" follow-ups.</p>
<p>The exact prompts here are practice, not a reported question. Writing
<code>Promise.all</code> by hand is the standard way to check that someone
understands promises rather than only <code>await</code>, and the concurrency
limiter in level 3 is the usual "efficiency?" follow-up.</p>

<h3>What the judge hands you</h3>
<ul>
  <li>The promises you receive are created by the judge and settle only when the test script says so: <code>resolve a 1</code> or <code>reject b boom</code>. No real time passes, so nothing depends on timers.</li>
  <li>After each step the judge lets every promise chain run to the end, then prints what settled: <code>r1 all resolved [1, 2, 3]</code>, or <code>r1 all rejected Error: boom</code>. A function that has not settled yet prints <code>pending</code> once, right after it is called.</li>
  <li>Inputs can hold plain values (printed as numbers in the script), promises, and thenables: plain objects with a <code>then(onFulfilled, onRejected)</code> method that must be treated like promises.</li>
  <li>Strings are printed in double quotes. An error the judge created prints as <code>Error: message</code>. An error the engine created, such as the <code>TypeError</code> for a value that is not iterable, prints by name only, because browsers word the message differently.</li>
</ul>

<h3>Rules for every level</h3>
<ul>
  <li>JavaScript only. Do not import anything.</li>
  <li>You may use <code>new Promise</code>, <code>Promise.resolve</code>, <code>Promise.reject</code>, <code>then</code>, <code>catch</code>, <code>finally</code>, <code>async</code> and <code>await</code>.</li>
  <li>While levels 1 and 2 run, <code>Promise.all</code>, <code>Promise.allSettled</code>, <code>Promise.any</code> and <code>Promise.race</code> are replaced with versions that throw. Your own functions may call each other.</li>
  <li>Always return a promise. Bad input, such as a value that is not iterable, makes the returned promise reject. It never throws out of your function.</li>
</ul>
`

export const jsPromiseAll: Problem = {
  slug: 'js-promise-all',
  title: 'promiseAll and a Little Async',
  difficulty: 'Medium',
  budgetMinutes: 45,
  companies: ['hubspot'],
  category: 'javascript',
  group: 'javascript',
  topics: ['JavaScript', 'Promises', 'Async', 'Concurrency'],
  oopFocus: [
    'Count settled inputs instead of assuming they settle in order',
    'Write results by index so input order survives any settle order',
    'Let Promise.resolve normalise values, promises and thenables in one step',
    'Keep a fixed number of tasks in flight and stop cleanly on the first failure',
  ],
  summary:
    'Rebuild Promise.all, then allSettled and any with AggregateError, then a mapLimit that never has more than limit tasks in flight. Promises settle only when the test script says so.',
  description,
  functional: true,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'promiseAll',
      goal: 'Rebuild Promise.all',
      description: 'The classic: order, plain values, empty input and the first rejection.',
      statement: `
<h3>Objective</h3>
<p>Write a function that behaves like <code>Promise.all</code>.</p>

<p>This level adds:</p>

<pre><code>function promiseAll(iterable)   // returns a promise</code></pre>

<h3>promiseAll(iterable)</h3>
<p>Return a promise that waits for every item of <code>iterable</code>.</p>
<p>Requirements:</p>
<ul>
  <li>When every item has fulfilled, resolve with an array of their values, in input order. The order in which they happen to settle does not matter.</li>
  <li>An item that is not a promise counts as already fulfilled with itself. A thenable is waited on like a promise.</li>
  <li>An empty iterable resolves with <code>[]</code>.</li>
  <li>As soon as any item rejects, reject with that reason. Do not wait for the others. Later rejections are ignored.</li>
  <li>Accept any iterable: an array, a <code>Set</code>, a generator or a string. Read it once.</li>
  <li>If <code>iterable</code> is not iterable, the returned promise rejects with a <code>TypeError</code>.</li>
  <li>The same promise may appear more than once. Each position gets its value.</li>
</ul>

<h3>Important</h3>
<p>The tests print every settle event in the order it happens, so resolving
early, resolving late or rejecting late all show up as a wrong line.</p>
<p>A value of <code>undefined</code>, <code>0</code> or <code>false</code> is
still a result. Do not use the results array itself to decide whether an item
has settled.</p>

<h3>Example</h3>
<pre><code>promiseAll([p1, 2, p3])     // pending until p1 and p3 fulfil
// p3 fulfils with 3, then p1 with 1
                            // resolves [1, 2, 3]

promiseAll([])              // resolves []
promiseAll([p4, p5])        // p5 rejects with Error: boom: rejects at once</code></pre>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'allSettled and any',
      goal: 'Rebuild Promise.allSettled and Promise.any',
      description: 'Two more combinators, and AggregateError.',
      statement: `
<h3>Objective</h3>
<p>Write the two combinators that treat rejection differently.</p>

<p>This level adds:</p>

<pre><code>function promiseAllSettled(iterable)   // returns a promise
function promiseAny(iterable)          // returns a promise</code></pre>

<h3>promiseAllSettled(iterable)</h3>
<p>Wait for every item, fulfilled or rejected, and resolve with one object
per item, in input order:</p>
<pre><code>{ status: 'fulfilled', value }    // keys in this order
{ status: 'rejected', reason }</code></pre>
<ul>
  <li>It never rejects because an item rejected.</li>
  <li>An empty iterable resolves with <code>[]</code>.</li>
  <li>A value that is not iterable rejects with a <code>TypeError</code>, the same as level 1.</li>
</ul>

<h3>promiseAny(iterable)</h3>
<p>Resolve with the value of the first item to fulfil.</p>
<ul>
  <li>Rejections are ignored while any item could still fulfil.</li>
  <li>When every item has rejected, reject with an <code>AggregateError</code> whose <code>errors</code> array holds the reasons in input order, not in the order they arrived.</li>
  <li>An empty iterable rejects at once with an <code>AggregateError</code> whose <code>errors</code> is <code>[]</code>.</li>
  <li>A plain value fulfils straight away, so it wins unless an earlier item has already fulfilled.</li>
  <li>A value that is not iterable rejects with a <code>TypeError</code>.</li>
</ul>
<p><code>new AggregateError(errors, message)</code> is built in. The judge
checks that the rejection is an <code>AggregateError</code> and prints its
<code>errors</code>. The message is not checked.</p>

<h3>Example</h3>
<pre><code>promiseAllSettled([p1, p2])
// p2 rejects with Error: boom, p1 fulfils with 1
// resolves [{ status: 'fulfilled', value: 1 }, { status: 'rejected', reason: Error: boom }]

promiseAny([p3, p4])
// p4 rejects with Error: late, then p3 with Error: early
// rejects AggregateError, errors [Error: early, Error: late]</code></pre>
`,
    },
    {
      level: 3,
      minutes: 20,
      title: 'mapLimit',
      goal: 'Run async work with at most limit tasks in flight',
      description: 'The efficiency follow-up: a concurrency limiter that keeps the pipe full.',
      statement: `
<h3>Objective</h3>
<p>Run an async function over a list of items without starting more than
<code>limit</code> of them at a time.</p>

<p>This level adds:</p>

<pre><code>function mapLimit(items, limit, asyncFn)   // returns a promise</code></pre>

<h3>mapLimit(items, limit, asyncFn)</h3>
<p>Call <code>asyncFn(item, index)</code> for every item of the array
<code>items</code>, and resolve with an array of the results in input
order.</p>
<p>Requirements:</p>
<ul>
  <li>Never have more than <code>limit</code> calls in flight. A call is in flight from the moment you call <code>asyncFn</code> until the promise it returned settles.</li>
  <li>Keep the pipe full. Start items in input order, the first <code>limit</code> straight away, and start the next one as soon as any one finishes. Waiting for a whole batch to finish before starting the next batch is too slow, and the tests catch it.</li>
  <li><code>asyncFn</code> may return a plain value instead of a promise. Treat it as a task that has already finished.</li>
  <li>If a call's promise rejects, reject with that reason at once. From then on start nothing new. Calls already in flight are left to finish, and their results are ignored.</li>
  <li>If <code>asyncFn</code> throws instead of returning, that is a failure at that moment: reject with the error and start nothing after it.</li>
  <li>An empty <code>items</code> resolves with <code>[]</code> and never calls <code>asyncFn</code>.</li>
  <li><code>limit</code> is a whole number of at least 1, and may be larger than the number of items.</li>
</ul>
<p>In this level the built-in combinators are back. Your own
<code>promiseAll</code> works too.</p>

<h3>Important</h3>
<p>The judge's <code>asyncFn</code> prints a <code>start</code> line with the
number of its calls in flight each time you call it. When the run settles it
prints the result and the highest number that were ever in flight at once.</p>

<h3>Example</h3>
<pre><code>mapLimit(['a', 'b', 'c', 'd'], 2, asyncFn)
// start a, start b
// a finishes with "A"          -&gt; start c, while b is still running
// c finishes with "C"          -&gt; start d
// b finishes, then d
// resolves ["A", "B", "C", "D"], never more than 2 in flight</code></pre>
`,
    },
  ],
  hints: [
    'Build the promise with new Promise((resolve, reject) => { ... }) and do all the work inside the executor. A throw in there, such as spreading a number, becomes a rejection for free.',
    'Spread the iterable into an array first: [...iterable]. Then you know how many items there are, and an empty one can resolve at once.',
    'Wrap every item in Promise.resolve(item). That one call handles plain values, promises and thenables.',
    'Keep a counter of items still pending and write each value into results[index]. Resolve when the counter reaches zero, never when results looks full.',
    'Passing reject straight in as the second argument to then is enough for the first rejection. A promise settles only once, so later calls to reject do nothing.',
    'promiseAny is promiseAll with the roles swapped: resolve on the first fulfilment, count rejections, and keep the errors by index.',
    'For mapLimit keep a next index, a finished count and a failed flag. A helper that starts the next item calls itself again from each completion.',
    'Check the failed flag before starting anything. A worker loop that awaits and then carries on without checking keeps starting tasks after the run has already rejected.',
  ],
  editorial: `
<h3>Level 1: the counter, not the array</h3>
<pre><code>function promiseAll(iterable) {
  return new Promise((resolve, reject) =&gt; {
    const items = [...iterable]
    const results = new Array(items.length)
    let remaining = items.length
    if (remaining === 0) return resolve(results)
    items.forEach((item, index) =&gt; {
      Promise.resolve(item).then((value) =&gt; {
        results[index] = value
        if (--remaining === 0) resolve(results)
      }, reject)
    })
  })
}</code></pre>
<ul>
  <li><code>results[index]</code> keeps input order whatever the settle order.</li>
  <li>The counter decides when everything is done. <code>results.length</code> is already full of holes from the start, and checking for <code>undefined</code> breaks on a legitimate <code>undefined</code> result.</li>
  <li>Passing <code>reject</code> directly is safe because a promise settles once. Later rejections and resolutions are ignored by the promise itself.</li>
  <li>Spreading inside the executor turns a non-iterable into a rejection rather than a synchronous throw.</li>
</ul>

<h3>Level 2</h3>
<p><code>allSettled</code> maps every item to a promise that always fulfils
with a description, then hands the list to <code>promiseAll</code>.
<code>any</code> mirrors level 1: count rejections, keep their reasons by
index, and resolve on the first fulfilment. The empty case needs care in
both. <code>all</code> and <code>allSettled</code> resolve <code>[]</code>,
<code>any</code> rejects, because "the first one to fulfil" does not exist.</p>

<h3>Level 3: keep the pipe full</h3>
<pre><code>const startNext = () =&gt; {
  if (failed || next &gt;= list.length) return
  const index = next++
  let pending
  try { pending = Promise.resolve(asyncFn(list[index], index)) }
  catch (error) { return fail(error) }
  pending.then((value) =&gt; {
    if (failed) return
    results[index] = value
    if (++finished === list.length) resolve(results)
    else startNext()
  }, fail)
}
for (let i = 0; i &lt; Math.min(limit, list.length); i++) startNext()</code></pre>
<p>Each completion starts exactly one new task, so the number in flight stays
at <code>limit</code> until the list runs out. The worker pool version
(<code>limit</code> async loops that each take the next index) is just as
good, provided every loop checks the failed flag before it starts anything.</p>

<h3>Complexity</h3>
<ul>
  <li><code>promiseAll</code>, <code>promiseAllSettled</code>, <code>promiseAny</code>: O(n) time and memory for n items, plus one <code>then</code> per item.</li>
  <li><code>mapLimit</code>: O(n) bookkeeping. Wall time is about the sum of task durations divided by <code>limit</code>, which batching cannot match when durations vary.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li><code>results.push(value)</code>, which records settle order instead of input order.</li>
  <li>Resolving when <code>results.length === items.length</code>, which is true from the start with <code>new Array(n)</code>, or never with <code>[]</code> and holes.</li>
  <li>Checking <code>item instanceof Promise</code> to decide what to wait for, which treats a thenable as a plain value.</li>
  <li>Forgetting the empty input, so the promise never settles.</li>
  <li><code>Array.from(iterable)</code> on a number returns <code>[]</code> instead of failing.</li>
  <li>A batched <code>mapLimit</code>: <code>await Promise.all(chunk)</code> in a loop. It respects the limit but leaves slots idle behind the slowest task of each batch.</li>
  <li>A worker that keeps pulling items after another worker failed.</li>
</ul>

<h3>Follow-ups interviewers push</h3>
<ul>
  <li><strong>promiseRace.</strong> Settle with whichever item settles first. Why does an empty race stay pending forever?</li>
  <li><strong>Timeouts.</strong> Write <code>withTimeout(promise, ms)</code> on top of race, and explain why the losing promise keeps running.</li>
  <li><strong>Cancellation.</strong> On the first failure in <code>mapLimit</code>, tell the tasks in flight to stop. Pass an <code>AbortSignal</code> to <code>asyncFn</code>.</li>
  <li><strong>Retries.</strong> Retry each failed task up to n times with backoff before failing the run.</li>
  <li><strong>Event loop order.</strong> What does <code>console.log</code> print, in order, for a mix of sync code, <code>Promise.resolve().then</code> and <code>setTimeout(0)</code>? Microtasks drain before the next macrotask.</li>
</ul>
`,
  starter: { javascript: starterJavaScript },
  runner: { javascript: runnerJavaScript },
  reference: { javascript: referenceJavaScript },
  loadTests: () => import('./js-promise-all.tests.json').then((module) => module.default as TestCase[]),
}
