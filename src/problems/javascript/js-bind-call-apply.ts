import type { Problem, TestCase } from '../types'
import referenceJavaScript from './js-bind-call-apply.reference.js?raw'
import runnerJavaScript from './js-bind-call-apply.runner.js?raw'
import starterJavaScript from './js-bind-call-apply.starter.js?raw'

const description = `
<h3>Objective</h3>
<p>Rebuild the three methods every JavaScript function inherits for
controlling <code>this</code>, without using any of them. You add your
versions to <code>Function.prototype</code>, so every function in the program
gets them. The requirements come in three levels.</p>

<h3>How HubSpot asks this</h3>
<p>HubSpot's own prep page says the JavaScript session is about the depths of
the language: core JavaScript rather than frameworks or tools. A 2022 report
on Blind listed the topics as prototypes, closures, <code>call</code>,
<code>apply</code>, <code>bind</code>, and spread and rest. Frontend
candidates in 2025 described about twenty small prompts, each pushed further
with "edge cases?", and Glassdoor reports include "what does this
<code>console.log</code> print?" questions.</p>
<p>Writing these by hand is practice, not a reported prompt. It is the
fastest way to be sure you can answer every "what is <code>this</code>
here?" question, because you have to make each rule happen yourself.</p>

<h3>How this works without call</h3>
<p>A function called as a method, <code>obj.m()</code>, runs with
<code>this</code> set to <code>obj</code>. So to run <code>fn</code> with a
chosen <code>this</code>, put <code>fn</code> on the context object under a
fresh <code>Symbol</code>, call it as a method of the context, and remove it
again. A <code>Symbol</code> key cannot clash with any key the context already
has, and <code>Object.keys</code> and <code>JSON.stringify</code> never see
it.</p>

<h3>What the judge checks</h3>
<ul>
  <li>Each test runs named scenarios with functions the judge wrote, and prints one line per check: the result as <code>-&gt; value</code>, or <code>threw TypeError</code>.</li>
  <li>While your methods run, <code>Function.prototype.call</code>, <code>Function.prototype.apply</code>, <code>Function.prototype.bind</code> and <code>Reflect.apply</code> are replaced with versions that throw. A line that says <code>used Function.prototype.call, which is not allowed</code> means your code reached for one of them. Spread, rest and <code>Reflect.construct</code> are fine.</li>
  <li>Your methods may call each other.</li>
  <li>Strings are printed in double quotes. The global object prints as <code>globalThis</code>. An error the engine raised prints by name only, since browsers word the message differently.</li>
</ul>
`

export const jsBindCallApply: Problem = {
  slug: 'js-bind-call-apply',
  title: 'this, call, apply and bind',
  difficulty: 'Hard',
  budgetMinutes: 50,
  companies: ['hubspot'],
  category: 'javascript',
  group: 'javascript',
  topics: ['JavaScript', 'this', 'Prototypes', 'Closures', 'Spread and rest'],
  oopFocus: [
    'Know exactly how a call site decides this, because you have to make it happen',
    'Extend Function.prototype and clean up after yourself with a Symbol key',
    'Use rest and spread to collect and forward arguments without apply',
    'Handle new on a bound function: ignore the bound this and keep the prototype chain',
  ],
  summary:
    'Implement Function.prototype.myCall, myApply and myBind without call, apply or bind: globalThis for null, boxed primitives, partial application, and new on a bound function.',
  description,
  functional: true,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'myCall and myApply',
      goal: 'Run a function with a chosen this',
      description: 'Attach, call, detach, and the edge cases interviewers ask about.',
      statement: `
<h3>Objective</h3>
<p>Write <code>myCall</code> and <code>myApply</code> on
<code>Function.prototype</code>.</p>

<p>This level adds:</p>

<pre><code>Function.prototype.myCall = function (context, ...args) { ... }
Function.prototype.myApply = function (context, args) { ... }</code></pre>

<h3>fn.myCall(context, ...args)</h3>
<p>Run <code>fn</code> with <code>this</code> set to <code>context</code> and
the given arguments, and return what it returns.</p>
<ul>
  <li>When <code>context</code> is <code>null</code> or <code>undefined</code>, <code>this</code> is <code>globalThis</code>.</li>
  <li>When <code>context</code> is a primitive (a number, string or boolean), <code>this</code> is its wrapper object. <code>Object(5)</code> is a <code>Number</code> object whose <code>valueOf()</code> is 5.</li>
  <li>Attach under a fresh <code>Symbol</code>. During the call, <code>this</code> has exactly the string keys it had before, and its own properties keep their values. A context with its own <code>fn</code> property still sees that value as <code>this.fn</code>.</li>
  <li>Remove what you attached, also when <code>fn</code> throws. The same error object reaches the caller.</li>
  <li>Calls can nest: <code>fn</code> may itself call <code>myCall</code>, on the same context or another one.</li>
  <li>When <code>this</code> (the function <code>myCall</code> was called on) is not a function, throw a <code>TypeError</code>.</li>
</ul>

<h3>fn.myApply(context, args)</h3>
<p>The same as <code>myCall</code>, with the arguments given as one list.</p>
<ul>
  <li>When <code>args</code> is <code>null</code>, <code>undefined</code> or missing, call <code>fn</code> with no arguments.</li>
  <li><code>args</code> can be an array or any array-like object: <code>arguments</code>, or <code>{ length: 2, 0: 'a', 1: 'b' }</code>.</li>
  <li>When <code>args</code> is anything else, such as a number, a string or a boolean, throw a <code>TypeError</code>. A string is iterable, but the built-in <code>apply</code> still refuses it.</li>
  <li>The same <code>TypeError</code> rule as <code>myCall</code> when it is not called on a function.</li>
</ul>

<h3>Important</h3>
<p>Do not use <code>call</code>, <code>apply</code>, <code>bind</code> or
<code>Reflect.apply</code>. The judge switches them off while your methods
run.</p>
<p>Write the methods with <code>function</code>, not arrow functions. An arrow
function has no <code>this</code> of its own, so it cannot see the function
<code>myCall</code> was called on.</p>

<h3>Example</h3>
<pre><code>function greet(greeting) { return greeting + ', ' + this.name }

greet.myCall({ name: 'Ada' }, 'Hi')        // "Hi, Ada"
greet.myApply({ name: 'Lin' }, ['Hey'])    // "Hey, Lin"

function getThis() { return this }
getThis.myCall(null) === globalThis        // true
typeof getThis.myCall(5)                   // "object"</code></pre>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'myBind',
      goal: 'Fix this and some arguments for later',
      description: 'Partial application, and a this that cannot be changed afterwards.',
      statement: `
<h3>Objective</h3>
<p>Write <code>myBind</code> on <code>Function.prototype</code>.</p>

<p>This level adds:</p>

<pre><code>Function.prototype.myBind = function (context, ...boundArgs) { ... }</code></pre>

<h3>fn.myBind(context, ...boundArgs)</h3>
<p>Return a new function, the bound function. Calling it with
<code>...args</code> runs <code>fn</code> with <code>this</code> set to
<code>context</code> and the arguments <code>...boundArgs, ...args</code>,
and returns what <code>fn</code> returns.</p>
<ul>
  <li>Binding does not run <code>fn</code>.</li>
  <li><code>context</code> follows the level 1 rules: <code>null</code> and <code>undefined</code> become <code>globalThis</code>, primitives are boxed.</li>
  <li>The bound <code>this</code> cannot be changed. Calling the bound function as a method of another object, or through <code>myCall</code> or <code>myApply</code>, still uses <code>context</code>.</li>
  <li>Binding a bound function again keeps the first <code>this</code> and adds the new arguments after the first ones.</li>
  <li>Every call starts from <code>boundArgs</code> again. Arguments from one call never leak into the next.</li>
  <li>Errors thrown by <code>fn</code> reach the caller unchanged.</li>
  <li>When it is not called on a function, throw a <code>TypeError</code> straight away.</li>
</ul>

<h3>Important</h3>
<p>The no <code>call</code>, <code>apply</code> or <code>bind</code> rule
covers the bound function too, every time it runs. Your own
<code>myCall</code> and <code>myApply</code> are the tools for it.</p>

<h3>Example</h3>
<pre><code>function add3(a, b, c) { return a + b + c }
const addTo1 = add3.myBind(null, 1)
addTo1(2, 3)                         // 6

function greet(greeting) { return greeting + ', ' + this.name }
const hi = greet.myBind({ name: 'Ada' }, 'Hi')
const other = { name: 'Other', hi }
other.hi()                           // "Hi, Ada", not "Hi, Other"</code></pre>
`,
    },
    {
      level: 3,
      minutes: 20,
      title: 'new on a bound function',
      goal: 'Make the bound function work as a constructor',
      description: 'The bound this is ignored, the prototype chain is kept and instanceof works.',
      statement: `
<h3>Objective</h3>
<p>Make the function returned by <code>myBind</code> behave like a built-in
bound function when it is called with <code>new</code>. There is no new
method to write. Change <code>myBind</code>.</p>

<h3>new bound(...args)</h3>
<p>Calling the bound function with <code>new</code> constructs
<code>fn</code> with the arguments <code>...boundArgs, ...args</code>.</p>
<ul>
  <li>The bound <code>context</code> is ignored. The constructor runs on a fresh object, and <code>context</code> is not changed.</li>
  <li>The result is an instance of <code>fn</code>: <code>result instanceof fn</code> is <code>true</code>, methods on <code>fn.prototype</code> work on it, and <code>result.constructor</code> is <code>fn</code>.</li>
  <li><code>result instanceof bound</code> is <code>true</code> as well.</li>
  <li>If <code>fn</code> returns an object, that object is the result. A returned primitive is ignored, the same as with plain <code>new</code>.</li>
  <li><code>fn</code> may be a class. A class can only be constructed, so calling its bound function without <code>new</code> throws a <code>TypeError</code>.</li>
  <li><code>fn</code> may be an arrow function. Its bound function can be called, but <code>new</code> on it throws a <code>TypeError</code>, because an arrow function cannot be constructed.</li>
  <li>A function bound twice can be constructed too.</li>
  <li>A call without <code>new</code> is still a plain call that uses <code>context</code>, even when it is made as a method of an instance of <code>fn</code>. So do not decide "was this <code>new</code>?" by checking <code>this instanceof bound</code>.</li>
</ul>

<h3>Important</h3>
<p>The same built-ins are switched off. <code>new</code>,
<code>new.target</code> and <code>Reflect.construct</code> are allowed.</p>

<h3>Example</h3>
<pre><code>function Point(x, y) { this.x = x; this.y = y }
Point.prototype.sum = function () { return this.x + this.y }

const context = { label: 'ctx' }
const AtX1 = Point.myBind(context, 1)
const p = new AtX1(2)          // { x: 1, y: 2 }
p.sum()                        // 3
p instanceof Point             // true
p instanceof AtX1              // true
context                        // { label: 'ctx' }, unchanged</code></pre>
`,
    },
  ],
  hints: [
    'Inside Function.prototype.myCall, this is the function being called. Store it on the context under a fresh Symbol: const key = Symbol(); target[key] = this.',
    'Call it as target[key](...args), then delete target[key] in a finally block so a throw cannot leave it behind.',
    'Object(context) boxes primitives and returns objects unchanged. Check null and undefined first, since Object(null) is a new empty object, not globalThis.',
    'myApply can check its args, turn an array-like into a real array with Array.from, and hand off to myCall with spread.',
    'myBind returns function (...args) { return target.myCall(context, ...boundArgs, ...args) }. The outer this is saved in a variable first, since the inner function gets its own this.',
    'new.target is undefined in a plain call and set when the function is called with new. That is the reliable test.',
    'Under new, return new target(...boundArgs, ...args). For instanceof bound, give the bound function a prototype that leads to target.prototype.',
  ],
  editorial: `
<h3>Level 1: attach, call, detach</h3>
<pre><code>Function.prototype.myCall = function (context, ...args) {
  if (typeof this !== 'function') throw new TypeError('not a function')
  const target = context == null ? globalThis : Object(context)
  const key = Symbol('myCall')
  target[key] = this
  try {
    return target[key](...args)
  } finally {
    delete target[key]
  }
}</code></pre>
<ul>
  <li>The method call <code>target[key](...)</code> is what sets <code>this</code>. Everything else is bookkeeping.</li>
  <li>A <code>Symbol</code> instead of a string like <code>"fn"</code> means the context's own <code>fn</code> survives, <code>Object.keys</code> during the call is unchanged, and nested calls each get their own key.</li>
  <li><code>finally</code> runs on both return and throw, so the context is always cleaned up.</li>
  <li><code>myApply</code> validates <code>args</code>, then spreads <code>Array.from(args)</code> into <code>myCall</code>. <code>[...args]</code> would fail on <code>{ length: 2, 0: 'a', 1: 'b' }</code>, which is not iterable, and would accept a string, which <code>apply</code> rejects.</li>
</ul>
<p>The honest limit: a frozen or sealed context cannot take a new property,
so this technique cannot run a function on it. The built-in
<code>call</code> has no such limit. Interviewers like it when you name that
yourself.</p>

<h3>Level 2: closures and partial application</h3>
<pre><code>Function.prototype.myBind = function (context, ...boundArgs) {
  const target = this
  return function (...args) {
    return target.myCall(context, ...boundArgs, ...args)
  }
}</code></pre>
<p>The closure holds <code>target</code>, <code>context</code> and
<code>boundArgs</code>. Spreading both lists into a new call builds a fresh
argument list each time, so nothing leaks between calls. Binding twice works
on its own: the outer bound function calls the inner one, which ignores the
<code>this</code> it receives.</p>

<h3>Level 3: new</h3>
<pre><code>function bound(...args) {
  if (new.target) return new target(...boundArgs, ...args)
  return target.myCall(context, ...boundArgs, ...args)
}
if (target.prototype) bound.prototype = target.prototype</code></pre>
<ul>
  <li><code>new target(...)</code> gives the right prototype, runs classes, honours a returned object and throws for arrow functions, all for free. Returning an object from <code>bound</code> under <code>new</code> replaces the fresh <code>this</code>.</li>
  <li><code>instanceof bound</code> looks for <code>bound.prototype</code> in the chain, so the reference points it at <code>target.prototype</code>. The catch is that the two now share one object. The classic MDN polyfill uses an empty intermediate function instead, so that adding to <code>bound.prototype</code> does not touch <code>target</code>. A <code>Symbol.hasInstance</code> method on <code>bound</code> is a third option.</li>
  <li>That old polyfill detects <code>new</code> with an <code>instanceof</code> check on <code>this</code>, which misfires when the bound function is called as a method of an instance. <code>new.target</code> does not.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>myCall</code>: O(n) in the number of arguments, to collect and spread them, plus one property add and delete.</li>
  <li><code>myApply</code>: O(n) to copy the array-like.</li>
  <li><code>myBind</code>: O(k) to bind k arguments, and O(k + n) per call to build the combined list.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li><code>context = context || globalThis</code>, which turns <code>0</code>, <code>""</code> and <code>false</code> into the global object.</li>
  <li>Attaching under a string key, which clobbers the context's own property and shows up in <code>Object.keys</code>.</li>
  <li>Deleting the key only on the success path.</li>
  <li>Writing the methods as arrow functions.</li>
  <li><code>boundArgs.push(...args)</code>, which mutates the bound list so every call adds to it.</li>
  <li>Using <code>this instanceof bound</code> to detect <code>new</code>.</li>
</ul>

<h3>Follow-ups interviewers push</h3>
<ul>
  <li><strong>Name and length.</strong> A built-in bound function is named <code>"bound fn"</code> and has <code>length</code> equal to <code>fn.length - boundArgs.length</code>, at least 0. Set both with <code>Object.defineProperty</code>.</li>
  <li><strong>Arrow functions and this.</strong> What does <code>arrow.myCall(obj)</code> do? Nothing to <code>this</code>: an arrow keeps the <code>this</code> of where it was written, for <code>call</code>, <code>apply</code> and <code>bind</code> alike.</li>
  <li><strong>Strict mode.</strong> In strict code, the built-in <code>call(null)</code> leaves <code>this</code> as <code>null</code> and does not box primitives. Which rules here change?</li>
  <li><strong>console.log questions.</strong> Predict the output of <code>const f = obj.method; f()</code>, a method passed to <code>setTimeout</code>, and an arrow function inside a method. Each one is a rule you implemented here.</li>
</ul>
`,
  starter: { javascript: starterJavaScript },
  runner: { javascript: runnerJavaScript },
  reference: { javascript: referenceJavaScript },
  loadTests: () =>
    import('./js-bind-call-apply.tests.json').then((module) => module.default as TestCase[]),
}
