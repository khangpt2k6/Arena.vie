import type { Problem, TestCase } from '../types'
import referenceJavaScript from './js-tagged-logger.reference.js?raw'
import runnerJavaScript from './js-tagged-logger.runner.js?raw'
import starterJavaScript from './js-tagged-logger.starter.js?raw'

const description = `
<h3>Objective</h3>
<p>Build a small logger four times, each time one layer deeper into how
JavaScript functions work: a closure, a factory that returns several closures,
a constructor with shared methods, and finally what happens to <code>this</code>
when a method is handed to someone else. This is a JavaScript round, so it ships
in JavaScript only.</p>

<h3>How HubSpot asks this</h3>
<p>HubSpot's prep page says the JavaScript session is about the depths of the
language, core functions rather than a framework. Candidates report the same
chain of prompts across several years: "create a logger function that logs only
if the app is not in production", then "a function that returns a logger that
logs a specific tag in front of every message", then "implement it using
prototypes". Others were asked for a Log4J style logger, or for closure and
prototype questions in general. Each step is small, and after each one the
interviewer asks "edge cases?" and "efficiency?" before pushing one level
deeper.</p>

<h3>How your output is judged</h3>
<ul>
  <li>Your loggers write with <code>console.log</code>, <code>console.info</code>, <code>console.warn</code> and <code>console.error</code>. While the judge calls into your code it captures those four, and prints each captured call the way a console would: <code>console.&lt;method&gt;:</code> followed by the arguments separated by spaces.</li>
  <li>Strings print as they are. Objects and arrays are inspected, so an object argument shows as <code>{ id: 7 }</code>. If you turn arguments into one string first, it shows as <code>[object Object]</code>.</li>
  <li>A call that wrote nothing prints <code>silent</code>.</li>
  <li>Look the console method up when you log, inside the function you return. A reference saved when the logger was made, <code>const out = console.log</code>, slips past the capture.</li>
  <li><code>console.debug</code> is never captured. Use it for your own debugging, since a stray <code>console.log</code> inside a logger call would be judged.</li>
</ul>

<h3>Environments</h3>
<ul>
  <li><code>env</code> is a string such as <code>'development'</code>, <code>'staging'</code> or <code>'production'</code>, or missing.</li>
  <li>Only the exact string <code>'production'</code> counts as production. <code>'PRODUCTION'</code> and <code>'prod'</code> do not.</li>
</ul>
`

export const jsTaggedLogger: Problem = {
  slug: 'js-tagged-logger',
  title: 'Tagged logger: closures, prototypes, bind',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['hubspot'],
  category: 'javascript',
  group: 'javascript',
  topics: ['JavaScript', 'Closures', 'Prototypes', 'this and bind', 'Rest and spread'],
  oopFocus: [
    'Capture configuration in a closure once instead of passing it on every call',
    'Forward arguments with rest and spread instead of flattening them',
    'Share methods through a prototype, and know what that costs you in this',
    'Bind once and hand out the same function, so a listener can be removed again',
  ],
  summary:
    'A logger that is silent in production, then tagged, then rebuilt on a prototype with child tags, then made safe to pass around detached with bind.',
  description,
  functional: true,
  levels: [
    {
      level: 1,
      minutes: 5,
      title: 'Not in production',
      goal: 'Return a function that remembers its environment',
      description: 'A logger function that logs only outside production.',
      statement: `
<h3>Objective</h3>
<p>Write a function that makes a logger: a function that logs its arguments, unless the app runs in production.</p>

<p>This level adds:</p>

<pre><code>// JavaScript
function createLogger(env)   // returns a function log(...args)</code></pre>

<h3>createLogger(env)</h3>
<p>Return a function <code>log</code>. Each call <code>log(...args)</code>:</p>
<ul>
  <li>When <code>env</code> is not <code>'production'</code>, makes exactly one call <code>console.log(...args)</code>, with the same arguments in the same order.</li>
  <li>When <code>env</code> is <code>'production'</code>, writes nothing at all.</li>
</ul>
<p>Requirements:</p>
<ul>
  <li>Pass the arguments through unchanged, as separate arguments. Do not join them into one string: an object has to reach the console as an object.</li>
  <li>A call with no arguments is still one <code>console.log()</code> call.</li>
  <li>Every logger keeps its own <code>env</code>. Two loggers made with different environments do not affect each other.</li>
</ul>

<h3>Example</h3>
<pre><code>const log = createLogger('development')
log('server started', 8080)       // console.log: server started 8080
log({ user: 'ana', id: 7 })       // console.log: { user: "ana", id: 7 }

const quiet = createLogger('production')
quiet('server started', 8080)     // silent</code></pre>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'Tags and levels',
      goal: 'Return several closures that share one tag',
      description: 'A factory for a logger that puts a tag in front of every message.',
      statement: `
<h3>Objective</h3>
<p>The interviewer wants every line from one part of the app to be easy to
find, so each logger now carries a tag. It also gets the usual levels.</p>

<p>This level adds:</p>

<pre><code>// JavaScript
function createTaggedLogger(tag, env = 'development')   // returns { log, info, warn, error }</code></pre>

<h3>createTaggedLogger(tag, env)</h3>
<p>Return an object with four functions: <code>log</code>, <code>info</code>, <code>warn</code> and <code>error</code>. Each one, called with any arguments:</p>
<ul>
  <li>Calls the console method of the same name once (<code>info</code> calls <code>console.info</code>, and so on).</li>
  <li>Passes the string <code>'[' + tag + ']'</code> as the first argument, then every argument it was given, unchanged.</li>
</ul>
<p>Requirements:</p>
<ul>
  <li>When <code>env</code> is <code>'production'</code>, <code>log</code>, <code>info</code> and <code>warn</code> write nothing, and <code>error</code> still writes. Errors are the lines you need most in production.</li>
  <li>With no arguments, a method still writes the tag on its own.</li>
  <li>The four functions must work when they are pulled off the object, <code>const { warn } = logger; warn('x')</code>. The judge's <code>Detach</code> lines call them that way.</li>
  <li><code>tag</code> is a non-empty string without spaces.</li>
</ul>

<h3>Important</h3>
<p>The judge prints the tag and the arguments with spaces between them, so
<code>console.warn('[api]', 'slow', 1200)</code> shows as <code>console.warn: [api] slow 1200</code>.</p>

<h3>Example</h3>
<pre><code>const api = createTaggedLogger('api')
api.log('GET /users', 200)    // console.log: [api] GET /users 200
api.warn('slow', 1200)        // console.warn: [api] slow 1200
api.error({ code: 500 })      // console.error: [api] { code: 500 }

const { warn } = api
warn('still works')           // console.warn: [api] still works

const pay = createTaggedLogger('payments', 'production')
pay.info('retry')             // silent
pay.error('declined')         // console.error: [payments] declined</code></pre>
`,
    },
    {
      level: 3,
      minutes: 10,
      title: 'Prototypes',
      goal: 'Share one copy of each method across every logger',
      description: 'Rebuild the logger as a constructor with methods on its prototype.',
      statement: `
<h3>Objective</h3>
<p>Every logger from level 2 carries its own four functions. With thousands of
loggers that is thousands of copies. The interviewer asks you to implement it
using prototypes, so every logger shares one copy of each method, and to add
child loggers while you are at it.</p>

<p>This level adds:</p>

<pre><code>// JavaScript
function Logger(tag, env = 'development')   // a constructor function

Logger.prototype.log(...args)
Logger.prototype.info(...args)
Logger.prototype.warn(...args)
Logger.prototype.error(...args)
Logger.prototype.child(subTag)              // returns a Logger</code></pre>

<h3>new Logger(tag, env)</h3>
<ul>
  <li><code>log</code>, <code>info</code>, <code>warn</code> and <code>error</code> behave exactly as in level 2: the matching console method, <code>'[' + tag + ']'</code> first, the arguments unchanged, and only <code>error</code> in production.</li>
  <li>Each of the five methods is defined once, on <code>Logger.prototype</code>. No logger has an own property named <code>log</code>, <code>info</code>, <code>warn</code>, <code>error</code> or <code>child</code>. A logger may keep its own data, such as its tag and env, as own properties.</li>
  <li><code>Logger.prototype.constructor</code> is still <code>Logger</code>. Replacing <code>Logger.prototype</code> with an object literal loses it.</li>
  <li>Called without <code>new</code>, <code>Logger(tag, env)</code> returns a new Logger anyway. A <code>class</code> cannot be called without <code>new</code>, so write a function.</li>
  <li>A method reads the tag and env from <code>this</code> when it runs. <code>Logger.prototype.info.call(other, 'x')</code> writes with <code>other</code>'s tag.</li>
</ul>

<h3>child(subTag)</h3>
<p>Return a new Logger whose tag is the parent's tag, a colon, then <code>subTag</code>, and whose env is the parent's env. A child of <code>app</code> called <code>db</code> writes <code>[app:db]</code>, and its own child <code>pool</code> writes <code>[app:db:pool]</code>.</p>

<h3>Important</h3>
<p>The judge prints <code>instanceof=true</code> for each Logger it makes, with
<code>new</code> (<code>New</code> lines), without it (<code>Plain</code>) or with
<code>child</code>. A <code>Proto</code> line prints <code>shared</code> for each
method found on <code>Logger.prototype</code> and on no logger made so far. A
<code>Ctor</code> line checks the constructor link. A <code>Borrow</code> line
calls a prototype method with <code>call</code> on another logger.</p>

<h3>Example</h3>
<pre><code>const app = new Logger('app')
app.info('started')            // console.info: [app] started
const db = app.child('db')
db.warn('slow', 1200)          // console.warn: [app:db] slow 1200

const pay = Logger('payments') // no new, still a Logger
Logger.prototype.error.call(pay, 'card declined')
                               // console.error: [payments] card declined

app.info === db.info           // true, one shared function
Object.hasOwn(app, 'info')     // false</code></pre>
`,
    },
    {
      level: 4,
      minutes: 15,
      title: 'Losing this, and getting it back',
      goal: 'Make methods safe to pass around without copying them onto instances',
      description: 'Handle detached method calls and hand out stable bound copies.',
      statement: `
<h3>Objective</h3>
<p>The interviewer writes <code>const f = logger.info; f('x')</code>, then
<code>setTimeout(logger.error, 0)</code>, then
<code>button.addEventListener('click', logger.info)</code>. With prototype
methods, each of these loses <code>this</code>. Make the failure loud, and
give callers a safe way to pass the methods around.</p>

<p>This level adds:</p>

<pre><code>// JavaScript
Logger.prototype.bound()   // returns { log, info, warn, error }</code></pre>

<h3>A missing this is an error</h3>
<ul>
  <li>Any <code>Logger.prototype</code> method (<code>log</code>, <code>info</code>, <code>warn</code>, <code>error</code>, <code>child</code> or <code>bound</code>) called with a <code>this</code> that is not a Logger throws a <code>TypeError</code>. It never writes a line tagged <code>[undefined]</code>.</li>
  <li>The judge's <code>Detach</code> lines call a method with no <code>this</code> and print <code>throws TypeError</code> when it throws one.</li>
</ul>

<h3>bound()</h3>
<ul>
  <li>Return an object with four functions, <code>log</code>, <code>info</code>, <code>warn</code> and <code>error</code>, that work when called on their own and always write as this logger, production rule included.</li>
  <li>Calling <code>bound()</code> again on the same logger returns the same four functions, so <code>a.bound().info === a.bound().info</code>. That is what lets a listener added with one call be removed with another. Different loggers get different functions.</li>
  <li>Do not get there by binding every method onto every instance in the constructor. The level 3 rule still holds, and <code>bound</code> itself lives on the prototype too.</li>
</ul>

<h3>bind still works</h3>
<ul>
  <li><code>Function.prototype.bind</code> with leading arguments works on the methods: <code>logger.warn.bind(logger, 'retry', 3)('of 5')</code> writes <code>[app] retry 3 of 5</code>. This follows from forwarding the arguments correctly.</li>
  <li>Binding one of the <code>bound()</code> functions to another logger does not change which logger it writes as. A bound function's <code>this</code> cannot be changed again.</li>
</ul>

<h3>Important</h3>
<p><code>Bound</code> lines call <code>bound()</code> twice and print
<code>stable=true</code> when both answers hold the same four functions.
<code>On</code> and <code>Off</code> add and remove <code>logger.bound().method</code>
in a <code>Set</code> of listeners and print its size, and <code>Fire</code> calls
every listener on its own.</p>

<h3>Example</h3>
<pre><code>const app = new Logger('app')
const f = app.info
f('lost')                       // throws TypeError

const { info } = app.bound()
info('kept')                    // console.info: [app] kept
app.bound().info === info       // true

app.warn.bind(app, 'retry', 3)('of 5')
                                // console.warn: [app] retry 3 of 5</code></pre>
`,
    },
  ],
  hints: [
    'Level 1 is a closure: decide whether logging is on when the logger is made, and return a function that remembers it. Rest parameters in, spread out: (...args) => console.log(...args).',
    "For level 2, a small helper that takes a method name and returns a function saves writing the same body four times: const writer = (method) => (...args) => console[method]('[' + tag + ']', ...args).",
    'In level 3, assign each method onto Logger.prototype one at a time. Logger.prototype = { ... } replaces the object that held the constructor link.',
    'new.target is undefined when a function is called without new. if (!new.target) return new Logger(tag, env) handles the forgotten new.',
    'Inside a prototype method, this instanceof Logger tells you whether you were called on a Logger. Throw a TypeError when you were not.',
    'For bound(), make the four bound functions the first time and remember them per logger. A WeakMap keyed by the logger keeps them off the instance and lets a logger be collected when nothing else holds it.',
  ],
  editorial: `
<p>Every level is a few lines. What the interviewer is listening for is whether
you can say why each version is shaped the way it is, and what breaks when it
is not.</p>

<h3>Level 1: a closure</h3>
<pre><code>function createLogger(env) {
  const enabled = env !== 'production'
  return function log(...args) {
    if (enabled) console.log(...args)
  }
}</code></pre>
<p><code>env</code> is read once, when the logger is made, and the returned function closes over the result. Two traps:</p>
<ul>
  <li><strong>Flattening the arguments.</strong> <code>console.log(args.join(' '))</code> prints <code>[object Object]</code> for an object and loses the console's inspection. Rest parameters collect the arguments, spread passes them on as they were.</li>
  <li><strong>The <code>arguments</code> object.</strong> It works in a <code>function</code>, but an arrow function has none of its own, so <code>() =&gt; console.log(...arguments)</code> silently reads the enclosing function's arguments. Rest parameters are the modern answer.</li>
</ul>

<h3>Level 2: a factory of closures</h3>
<pre><code>function createTaggedLogger(tag, env = 'development') {
  const prefix = '[' + tag + ']'
  const writer = (method) =&gt; (...args) =&gt; {
    if (env === 'production' &amp;&amp; method !== 'error') return
    console[method](prefix, ...args)
  }
  return { log: writer('log'), info: writer('info'), warn: writer('warn'), error: writer('error') }
}</code></pre>
<p>Each returned function closes over <code>tag</code> and <code>env</code>, so it does not care how it is called: destructured, passed to <code>setTimeout</code>, stored in an array. That is the strength of the closure version, and the reason to remember it at level 4. Its cost is memory: four new functions per logger.</p>

<h3>Level 3: the prototype</h3>
<pre><code>function Logger(tag, env = 'development') {
  if (!new.target) return new Logger(tag, env)
  this.tag = tag
  this.env = env
}
Logger.prototype.info = function (...args) { write(this, 'info', args) }
// log, warn and error the same way
Logger.prototype.child = function (subTag) {
  return new Logger(this.tag + ':' + subTag, this.env)
}</code></pre>
<ul>
  <li><strong>Where methods live.</strong> A method assigned to <code>this</code> inside the constructor is a new function per instance, which is the level 2 cost again. On the prototype there is one function and every instance finds it through the prototype chain.</li>
  <li><strong>The constructor link.</strong> <code>Logger.prototype = { info() {...} }</code> is shorter, but the new object's <code>constructor</code> is <code>Object</code>. Code that does <code>new logger.constructor(...)</code> to make "another one of these" breaks.</li>
  <li><strong>Forgetting <code>new</code>.</strong> Without it, <code>this</code> is the global object in sloppy mode, so <code>this.tag = tag</code> writes a global variable and the call returns <code>undefined</code>. In strict mode it throws. <code>new.target</code> (or <code>this instanceof Logger</code> in older code) detects it.</li>
  <li><strong>Arrow functions on a prototype.</strong> <code>Logger.prototype.info = (...args) =&gt; ...</code> has no <code>this</code> of its own, so it can never see the logger.</li>
</ul>
<p>The <code>class</code> keyword produces the same prototype layout, which is a good thing to say out loud. It cannot be called without <code>new</code>, which is why this level asks for a function.</p>

<h3>Level 4: this, call, apply and bind</h3>
<p><code>this</code> is decided by how a function is called, not where it was defined. <code>logger.info('x')</code> passes <code>logger</code>, <code>f('x')</code> passes <code>undefined</code> (the global object in sloppy mode), and <code>setTimeout(logger.info)</code> calls it the second way. So the prototype version, unlike the closure one, breaks when a method is handed off. Two fixes are usual:</p>
<ul>
  <li><strong>Bind in the constructor</strong> (<code>this.info = this.info.bind(this)</code>, or arrow functions as class fields). Simple, but it brings back one function per method per instance, which is what level 3 removed.</li>
  <li><strong>Bind on demand and cache.</strong> <code>bound()</code> makes the four bound functions once per logger and returns the same ones every time. Instances that never need detached methods pay nothing. Remembering them in a <code>WeakMap</code> keeps them off the instance and does not keep a logger alive.</li>
</ul>
<p>The caching is not cosmetic. <code>el.addEventListener('click', logger.info.bind(logger))</code> followed by <code>el.removeEventListener('click', logger.info.bind(logger))</code> removes nothing, because every <code>bind</code> call makes a new function. The listener test is built on exactly that.</p>
<p>Two facts about <code>bind</code> the interviewer may probe: leading arguments are fixed in front (partial application), and a bound function's <code>this</code> cannot be changed by binding again, or by <code>call</code> and <code>apply</code>. Only <code>new</code> overrides it.</p>
<p>Throwing a <code>TypeError</code> when <code>this</code> is not a Logger turns a silent <code>[undefined]</code> line into an error at the call site. Built-in methods do the same: <code>Map.prototype.get.call({}, 1)</code> throws a <code>TypeError</code>.</p>

<h3>Follow-ups interviewers push</h3>
<ul>
  <li><strong>Log levels as a threshold.</strong> A minimum level (<code>debug &lt; info &lt; warn &lt; error</code>) instead of a production switch, settable per child.</li>
  <li><strong>Transports.</strong> Write to an injected sink instead of the console, which is also how you would test this without patching <code>console</code>.</li>
  <li><strong>Timestamps and lazy messages.</strong> Accept a function and only call it when the line will be written, so an expensive message costs nothing in production.</li>
  <li><strong>The prototype chain.</strong> <code>Object.getPrototypeOf(app) === Logger.prototype</code>, and a subclass made with <code>Object.create(Logger.prototype)</code> needs its own <code>constructor</code> set back.</li>
</ul>
`,
  starter: { javascript: starterJavaScript },
  runner: { javascript: runnerJavaScript },
  reference: { javascript: referenceJavaScript },
  loadTests: () => import('./js-tagged-logger.tests.json').then((module) => module.default as TestCase[]),
}
