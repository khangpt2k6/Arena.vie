import type { Problem, TestCase } from '../types'
import referenceJavaScript from './js-function-wrappers.reference.js?raw'
import runnerJavaScript from './js-function-wrappers.runner.js?raw'
import starterJavaScript from './js-function-wrappers.starter.js?raw'

const description = `
<h3>Objective</h3>
<p>Implement plain JavaScript functions that take a function and return a
new function that behaves like it, with something added. Do not use
frameworks or libraries. Each level adds functions.</p>

<h3>Test output</h3>
<ul>
  <li>The function your code receives is defined by the tests. It prints a <code>ran</code> line every time it actually runs, with its <code>this</code> and its arguments. A call your wrapper skipped shows up as a missing line.</li>
  <li>A <code>this</code> printed as <code>none</code> means the call had no receiver. A label such as <code>ana</code> means it was called as a method of an object with that label.</li>
  <li>Every call through your wrapper prints <code>call [args] -&gt; result</code>, or <code>call [args] threw Error: message</code>. Strings are printed in double quotes, so <code>"0"</code> and <code>0</code> look different.</li>
</ul>

<h3>Rules for every level</h3>
<ul>
  <li>JavaScript only. Do not import anything.</li>
  <li>Forward <code>this</code> and every argument exactly as the caller passed them, including arguments the wrapped function does not declare.</li>
  <li>If the wrapped function throws, the same error object must reach the caller. Do not catch it and throw a new one.</li>
</ul>
`

const source = `
<p>HubSpot's own prep page says the JavaScript session is about the depths of
the language: core JavaScript functions rather than third party frameworks or
tools. Frontend candidates in 2025 reported about twenty small prompts in one
session, each pushed further with "edge cases?" and "efficiency?" follow-ups.
Function definitions and function wrappers were on the reported topic list.</p>
<p>The exact functions here are practice, not a reported question. Level 1 is
the classic warm up for "write a function that returns a function". Levels 2
and 3 go where the follow-ups go: what happens to <code>this</code>, to
errors, to the function's name and length, and to calls spread out over
time.</p>
`

export const jsFunctionWrappers: Problem = {
  slug: 'js-function-wrappers',
  title: 'Function Wrappers: once, before, after',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['hubspot'],
  category: 'javascript',
  group: 'javascript',
  topics: ['JavaScript', 'Closures', 'this', 'Higher-order functions', 'Timers'],
  oopFocus: [
    'Keep private state in a closure instead of on a global or the function object',
    'Forward this and arguments with rest and spread so the wrapper is invisible',
    'Let errors pass through untouched and decide on purpose what a throw means for cached state',
    'Inject the clock so time-based code can be tested without real timers',
  ],
  summary:
    'Write higher-order functions the HubSpot JavaScript round leans on: once, a before/after wrapper that keeps name and length, a timing wrapper, then debounce and throttle on a fake clock.',
  description,
  source,
  functional: true,
  levels: [
    {
      level: 1,
      minutes: 5,
      title: 'once',
      goal: 'Run a function on its first call only',
      description: 'Return a function that runs once and remembers its result.',
      statement: `
<h3>Objective</h3>
<p>Implement <code>once(fn)</code>, which returns a function that runs
<code>fn</code> once and remembers the result.</p>

<p>This level adds:</p>

<pre><code>function once(fn)   // returns a function</code></pre>

<h3>once(fn)</h3>
<p>Return a new function. The first call runs <code>fn</code> with the same
<code>this</code> and arguments, and returns its result. Every later call
returns that same result without running <code>fn</code> again, regardless of
its arguments.</p>
<p>Requirements:</p>
<ul>
  <li>Forward <code>this</code>. If the returned function is called as <code>obj.method(1)</code>, <code>fn</code> sees <code>obj</code> as <code>this</code>.</li>
  <li>Forward every argument, even more than <code>fn</code> declares.</li>
  <li>Remember any result, including <code>undefined</code>, <code>0</code>, <code>null</code>, <code>""</code> and <code>false</code>.</li>
  <li>A call that throws does not count. The error reaches the caller unchanged, nothing is remembered, and the next call runs <code>fn</code> again. Once a call returns normally, that result is final.</li>
  <li>Each call to <code>once</code> returns a function with its own memory. Two wrappers around the same <code>fn</code> each run it once.</li>
</ul>

<h3>Important</h3>
<p>The tests check every return value and count how many times
<code>fn</code> ran.</p>
<p>The returned function must be a <code>function</code>, not an arrow
function.</p>

<h3>Example</h3>
<pre><code>let runs = 0
const init = once(function (x) { runs += 1; return x * 2 })
init(5)     // 10, runs is 1
init(7)     // 10, runs is still 1

const flaky = once(() =&gt; { throw new Error('boom') })
flaky()     // throws Error: boom
flaky()     // runs fn again, and throws again</code></pre>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'before, after and timing',
      goal: 'Wrap a function without changing what it looks like',
      description: 'Hooks around a call, and a wrapper that measures it, keeping name and length.',
      statement: `
<h3>Objective</h3>
<p>Implement two general wrappers: one that runs hooks around a call, and one
that measures how long the call took. A caller must not be able to tell the
wrapper from the original by its <code>this</code>, arguments, result,
errors, <code>name</code> or <code>length</code>.</p>

<p>This level adds:</p>

<pre><code>function wrap(fn, hooks)            // hooks is { before?, after? }, returns a function
function timed(fn, clock, report)   // returns a function</code></pre>

<h3>wrap(fn, hooks)</h3>
<p>Return a function that, on every call:</p>
<ol>
  <li>calls <code>hooks.before(...args)</code>, if there is one, with the caller's <code>this</code>,</li>
  <li>calls <code>fn(...args)</code> with the caller's <code>this</code>,</li>
  <li>calls <code>hooks.after(result, ...args)</code>, if there is one, with the caller's <code>this</code>,</li>
  <li>returns the result of <code>fn</code>.</li>
</ol>
<p>Requirements:</p>
<ul>
  <li>Either hook may be missing. <code>hooks</code> may be an empty object.</li>
  <li>The return value of <code>after</code> is ignored. The wrapper returns the result of <code>fn</code>.</li>
  <li>If <code>before</code> throws, <code>fn</code> and <code>after</code> do not run and the error reaches the caller.</li>
  <li>If <code>fn</code> throws, <code>after</code> does not run and the same error object reaches the caller.</li>
</ul>

<h3>timed(fn, clock, report)</h3>
<p>Return a function that calls <code>fn</code> with the caller's
<code>this</code> and arguments and returns its result. After every call, it
calls <code>report(entry)</code> once to report how long the call took.</p>
<ul>
  <li><code>entry</code> is an object with exactly these keys, in this order: <code>{ name, ms, ok }</code>.</li>
  <li><code>name</code> is <code>fn.name</code>, or <code>"anonymous"</code> if <code>fn.name</code> is empty.</li>
  <li><code>ms</code> is <code>clock.now()</code> after the call minus <code>clock.now()</code> before it. The test clock only moves when the wrapped function spends time. Do not use <code>Date.now()</code> or <code>performance.now()</code>.</li>
  <li><code>ok</code> is <code>true</code> if <code>fn</code> returned and <code>false</code> if it threw. A call that throws is still reported, and then the same error reaches the caller.</li>
</ul>

<h3>Name and length</h3>
<p>Both wrappers return a function whose <code>name</code> and
<code>length</code> equal those of <code>fn</code>.</p>

<h3>Important</h3>
<p>The tests print <code>wrap name="..." length=N</code> or
<code>timed name="..." length=N</code> as soon as your wrapper is returned,
then a <code>before</code>, <code>after</code> or <code>report</code> line
each time one is called. Wrappers can be stacked: a wrapper around a wrapper
still has the original name and length.</p>

<h3>Example</h3>
<pre><code>function add(a, b) { return a + b }

const logged = wrap(add, {
  before(...args) { console.log('calling with', args) },
  after(result) { console.log('got', result) },
})
logged(2, 3)                     // logs both lines, returns 5
logged.name                      // "add"
logged.length                    // 2

const measured = timed(add, clock, (entry) =&gt; console.log(entry))
measured(1, 1)                   // logs { name: "add", ms: 0, ok: true }, returns 2</code></pre>
`,
    },
    {
      level: 3,
      minutes: 20,
      title: 'debounce and throttle',
      goal: 'Control when calls spread over time actually run',
      description: 'Debounce and throttle a function on a test-controlled clock.',
      statement: `
<h3>Objective</h3>
<p>Implement two wrappers that decide when a burst of calls actually reaches
the wrapped function. Both use a clock passed in by the tests, which control
time exactly.</p>

<p>This level adds:</p>

<pre><code>function debounce(fn, wait, clock)   // returns a function with a cancel() method
function throttle(fn, wait, clock)   // returns a function with a cancel() method</code></pre>

<h3>The clock</h3>
<pre><code>clock.now()                 // the current time in ms, a number
clock.schedule(callback, ms) // run callback once, ms from now; returns an id
clock.cancel(id)            // forget a scheduled callback that has not run yet</code></pre>
<ul>
  <li>Time only moves when the test says so. While a scheduled callback runs, <code>clock.now()</code> is the time it was due.</li>
  <li>Do not use <code>setTimeout</code> or <code>setInterval</code>. While these tests run they throw.</li>
  <li><code>wait</code> is always at least 1.</li>
</ul>

<h3>debounce(fn, wait, clock)</h3>
<p>Return a function that delays running <code>fn</code> until calls stop
for <code>wait</code> ms.</p>
<ul>
  <li>Each call cancels any pending run and schedules a new one <code>wait</code> ms later.</li>
  <li>When the pending run fires, <code>fn</code> runs once, with the <code>this</code> and the arguments of the last call.</li>
  <li>A call made exactly when a pending run fires starts a new burst.</li>
  <li><code>cancel()</code> drops the pending run, if any. The next call starts fresh.</li>
  <li>The debounced function returns <code>undefined</code>.</li>
</ul>

<h3>throttle(fn, wait, clock)</h3>
<p>Return a function that runs <code>fn</code> at most once per
<code>wait</code> ms, on both edges of the window.</p>
<ul>
  <li>If <code>fn</code> has never run, or last ran at least <code>wait</code> ms ago, and nothing is pending, a call runs <code>fn</code> right away.</li>
  <li>Otherwise the call is remembered, replacing any earlier remembered call, and <code>fn</code> runs with the remembered <code>this</code> and arguments exactly <code>wait</code> ms after its last run.</li>
  <li>That trailing run starts a new window, the same as a run made right away.</li>
  <li>A single call with nothing after it runs once. There is no extra trailing run.</li>
  <li><code>cancel()</code> drops the remembered call and resets the window, so the next call runs right away.</li>
  <li>The throttled function returns <code>undefined</code>.</li>
</ul>

<h3>Important</h3>
<p>Every line carries the time it happened, <code>t=...</code>. The tests
check when <code>fn</code> ran, with which <code>this</code> and which
arguments, and how many times.</p>

<h3>Example</h3>
<pre><code>const save = debounce(fn, 100, clock)
save(1)          // t=0, nothing runs
// 50 ms pass
save(2)          // t=50, the run moves to t=150
// 100 ms pass
                 // t=150: fn(2) runs once

const scroll = throttle(fn, 100, clock)
scroll(1)        // t=0: fn(1) runs now
scroll(2)        // t=30: remembered
scroll(3)        // t=60: replaces 2
                 // t=100: fn(3) runs
scroll(4)        // t=200: fn(4) runs now</code></pre>
`,
    },
  ],
  hints: [
    'once needs two pieces of state, a flag and a result, kept in the closure. Do not use the result itself as the flag: undefined is a valid result.',
    'To survive a throw, set the flag only after fn returns. A try block is not needed for that.',
    'Return function (...args) { ... fn.apply(this, args) ... }. An arrow function would take this from the place it was written, not from the caller.',
    'fn.name and fn.length are read-only, so wrapper.length = 2 silently does nothing. Object.defineProperty(wrapper, "length", { value: fn.length }) works because the property is configurable.',
    'timed has to report on a throw too. try { return fn.apply(this, args) } finally { report(...) } does both in one place.',
    'debounce keeps one timer id. Cancel it on every call and schedule a fresh one. Capture this and args in an arrow function passed to clock.schedule.',
    'throttle keeps three things: when fn last ran, the latest skipped call, and the timer id. Schedule the trailing run for lastRun + wait - now, and only when no timer is pending.',
  ],
  editorial: `
<h3>The shape every answer shares</h3>
<pre><code>function wrapper(fn) {
  // state lives here, one copy per wrapper
  return function (...args) {
    return fn.apply(this, args)
  }
}</code></pre>
<p>Three things make a wrapper invisible: a <code>function</code> rather than
an arrow, so it gets the caller's <code>this</code>; rest parameters to collect
every argument; and <code>apply</code> (or <code>call(this, ...args)</code>)
to pass both on. Spread replaced most uses of <code>apply</code> with
arguments, but it cannot set <code>this</code>, so <code>apply</code> stays.</p>

<h3>Level 1: once</h3>
<pre><code>function once(fn) {
  let done = false
  let result
  return function (...args) {
    if (done) return result
    result = fn.apply(this, args)
    done = true
    return result
  }
}</code></pre>
<p>The flag is set after the call, so a throw skips it and the next call
retries. That is a decision, and saying it out loud is the point of the
"edge cases?" follow-up. Lodash's <code>once</code> goes the other way: it
counts the call before running <code>fn</code>, so a throw uses up the one
call and every later call returns <code>undefined</code>. Either is
defensible. Not having thought about it is not.</p>
<p>Releasing <code>fn</code> after the first success (<code>fn = null</code>)
lets the garbage collector take whatever it closes over. Interviewers like
hearing that.</p>

<h3>Level 2: wrap and timed</h3>
<p>The only trick is the shape. <code>length</code> and <code>name</code> are
non-writable but configurable, so:</p>
<pre><code>Object.defineProperty(wrapper, 'name', { value: fn.name, configurable: true })
Object.defineProperty(wrapper, 'length', { value: fn.length, configurable: true })</code></pre>
<p><code>timed</code> uses <code>try</code>/<code>finally</code> so a single
report line covers both outcomes, and records <code>ok</code> just before the
<code>return</code>. Note that <code>return</code> inside <code>try</code>
still runs the <code>finally</code> block first.</p>

<h3>Level 3: debounce and throttle</h3>
<p>Debounce is one timer id: cancel, reschedule, and capture the last
<code>this</code> and <code>args</code> in the callback. Throttle needs more
care. The reference keeps <code>lastRun</code>, the latest skipped call and
the timer id. A call either runs now (window open, nothing pending) or
replaces the pending call and makes sure a timer exists for
<code>lastRun + wait</code>. The timer runs the pending call and moves
<code>lastRun</code> to its own time, which opens the next window.</p>
<p>Injecting the clock is the design lesson. The same code runs on
<code>setTimeout</code> in production by passing
<code>{ now: Date.now, schedule: setTimeout, cancel: clearTimeout }</code>,
and the tests never sleep.</p>

<h3>Complexity</h3>
<ul>
  <li><code>once</code>, <code>wrap</code>, <code>timed</code>: O(1) extra work per call on top of <code>fn</code>, O(1) memory per wrapper.</li>
  <li><code>debounce</code> and <code>throttle</code>: O(1) per call, plus whatever the clock charges for schedule and cancel. At most one timer is pending per wrapper.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Using an arrow function as the returned wrapper, so <code>this</code> is wrong for method calls.</li>
  <li><code>if (!result)</code> or <code>if (result === undefined)</code> as the "already ran" check.</li>
  <li>Assigning <code>wrapper.length = fn.length</code> and never noticing it did nothing.</li>
  <li>Catching the error in <code>timed</code> to report it and then throwing <code>new Error(e.message)</code>, which loses the original object and its stack.</li>
  <li>A throttle with no trailing run, which drops the last scroll position or the last keystroke.</li>
  <li>A throttle that schedules a trailing run after every immediate one, so a single call runs twice.</li>
</ul>

<h3>Follow-ups interviewers push</h3>
<ul>
  <li><strong>Async fn.</strong> If <code>fn</code> returns a promise, should <code>timed</code> measure until it settles? Check for a <code>then</code> method and report in <code>.finally</code>.</li>
  <li><strong>once with arguments.</strong> Turn it into memoize: cache by a key built from the arguments, and talk about what makes a good key and when the cache should forget.</li>
  <li><strong>Leading and trailing options.</strong> Lodash's <code>debounce</code> takes <code>{ leading, trailing, maxWait }</code>, and its <code>throttle</code> is a debounce with <code>maxWait = wait</code>. Sketch that.</li>
  <li><strong>flush().</strong> Run the pending call right now and return its result.</li>
  <li><strong>Used with new.</strong> What should <code>new (once(Point))(1, 2)</code> do? <code>new.target</code> tells the wrapper it was constructed.</li>
</ul>
`,
  starter: { javascript: starterJavaScript },
  runner: { javascript: runnerJavaScript },
  reference: { javascript: referenceJavaScript },
  loadTests: () =>
    import('./js-function-wrappers.tests.json').then((module) => module.default as TestCase[]),
}
