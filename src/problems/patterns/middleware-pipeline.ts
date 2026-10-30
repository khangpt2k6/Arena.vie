import type { Problem, TestCase } from '../types'
import referencePython from './middleware-pipeline.reference.py?raw'
import runnerPython from './middleware-pipeline.runner.py?raw'
import starterPython from './middleware-pipeline.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement a middleware pipeline. A request passes through a stack of
middleware to a terminal handler, and the response passes back out through the
same stack in reverse order.</p>

<p>The tests define two middleware classes of their own. They do not inherit
from anything in the starter:</p>

<pre><code>class TraceMiddleware:
    name: str                              # the mark it was built with
    def handle(self, request, nxt) -&gt; str  # logs "in:{name}", calls nxt(request), logs "out:{name}", returns that response

class HaltMiddleware:
    name = "halt"
    def handle(self, request, nxt) -&gt; str  # returns a fixed answer and never calls nxt</code></pre>

<p>Implement the following classes:</p>

<pre><code>class Terminal:
    name: str
    def __init__(self, prefix)
    def handle(self, request) -&gt; str


class TagMiddleware:
    name: str
    def __init__(self, tag)
    def handle(self, request, nxt) -&gt; str


class AuthMiddleware:
    name: str
    def __init__(self, token)
    def handle(self, request, nxt) -&gt; str


class RewriteMiddleware:
    name: str
    def __init__(self, find, replace)
    def handle(self, request, nxt) -&gt; str


class CacheMiddleware:
    name: str
    hits: int
    misses: int
    def __init__(self)
    def handle(self, request, nxt) -&gt; str


class Pipeline:
    def __init__(self, terminal)
    def use(self, middleware) -&gt; Pipeline
    def names(self) -&gt; str
    def handle(self, request) -&gt; str</code></pre>

<h3>Middleware and terminal</h3>
<ul>
  <li>A middleware is any object with a <code>name</code> attribute and a method <code>handle(request, nxt)</code> that returns a response string.</li>
  <li><code>nxt</code> is a function. <code>nxt(request)</code> runs the rest of the pipeline and returns its response.</li>
  <li>A middleware may call <code>nxt</code> with the request, call it with a changed request, or not call it at all.</li>
  <li>A terminal is the innermost handler. It has <code>handle(request)</code> with no <code>nxt</code>.</li>
</ul>

<h3>Built-in handlers</h3>
<ul>
  <li><code>Terminal(prefix)</code>: <code>name</code> is <code>"terminal"</code>. <code>handle(request)</code> returns <code>"{prefix}:{request}"</code>.</li>
  <li><code>TagMiddleware(tag)</code>: <code>name</code> is <code>tag</code>. Returns <code>"&lt;{tag}&gt;" + nxt(request) + "&lt;/{tag}&gt;"</code>.</li>
  <li><code>AuthMiddleware(token)</code>: <code>name</code> is <code>"auth"</code>. If <code>token</code> is not a substring of the request, return <code>"401"</code> and do not call <code>nxt</code>. Otherwise return <code>nxt(request)</code> unchanged.</li>
  <li><code>RewriteMiddleware(find, replace)</code>: <code>name</code> is <code>"rewrite"</code>. Replace every occurrence of <code>find</code> in the request with <code>replace</code>, call <code>nxt</code> with the new request, and return its response unchanged.</li>
  <li><code>CacheMiddleware()</code>: <code>name</code> is <code>"cache"</code>. <code>hits</code> and <code>misses</code> start at <code>0</code>.</li>
</ul>

<h3>Cache</h3>
<ul>
  <li>The cache key is the request as it reaches the <code>CacheMiddleware</code>.</li>
  <li>If the key is stored, add 1 to <code>hits</code> and return the stored response. Do not call <code>nxt</code>.</li>
  <li>Otherwise add 1 to <code>misses</code>, call <code>nxt(request)</code>, store the response under the key, and return it.</li>
  <li>The store and the counters belong to the <code>CacheMiddleware</code> object. If one object is used in two pipelines, both pipelines share its store and its counters.</li>
</ul>

<h3>Layer order</h3>
<ul>
  <li>The first middleware added with <code>use</code> is the outermost layer.</li>
  <li>After <code>use(a)</code> then <code>use(b)</code>, a request reaches <code>a</code>, then <code>b</code>, then the terminal. The response comes back through <code>b</code>, then <code>a</code>.</li>
  <li>A pipeline with no layers passes the request straight to the terminal.</li>
  <li>The same middleware object may be added more than once. Each addition is a separate layer.</li>
</ul>

<h3>Extensibility</h3>
<ul>
  <li><code>Pipeline</code> must not name any middleware class and must not check types.</li>
  <li>On a layer, <code>Pipeline</code> may only read <code>name</code> and call <code>handle(request, nxt)</code>. On the terminal it may only call <code>handle(request)</code>.</li>
  <li><code>TraceMiddleware</code> and <code>HaltMiddleware</code> must work in any position, alongside the built-in middleware.</li>
</ul>

<h3>Pipeline(terminal)</h3>
<p>Create a pipeline around <code>terminal</code>, with no layers.</p>

<h3>Pipeline.use(middleware)</h3>
<p>Add <code>middleware</code> as a new layer inside all existing layers, and
return the pipeline.</p>
<p>Requirements:</p>
<ul>
  <li>Return the same <code>Pipeline</code> object, so calls can be chained: <code>pipe.use(a).use(b)</code>.</li>
</ul>

<h3>Pipeline.names()</h3>
<p>Return the layer names joined by a single space, outermost first.</p>
<p>Requirements:</p>
<ul>
  <li>With no layers, return <code>"-"</code>.</li>
  <li>The terminal's name is never included.</li>
</ul>

<h3>Pipeline.handle(request)</h3>
<p>Run <code>request</code> through every layer and the terminal, and return
the response.</p>
<p>Requirements:</p>
<ul>
  <li>Each layer receives an <code>nxt</code> that runs the layers after it. The innermost layer's <code>nxt</code> runs the terminal.</li>
  <li><code>handle</code> may be called any number of times on the same pipeline.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li>Requests, prefixes, tags, tokens, <code>find</code> and <code>replace</code> are non-empty strings with no spaces.</li>
  <li>Responses are strings.</li>
</ul>

<h3>Important</h3>
<p>The tests verify:</p>
<ol>
  <li>The response of every <code>handle</code> call</li>
  <li>The value of <code>names()</code></li>
  <li>The order of the <code>TraceMiddleware</code> log, which shows which layers ran</li>
  <li>The <code>hits</code> and <code>misses</code> of every <code>CacheMiddleware</code></li>
</ol>
<p>Building the <code>nxt</code> functions in a loop with a lambda that reads
the loop variable gives every layer the last value of that variable, because
Python reads the variable when the lambda runs, not when it is created. Every
layer then calls the same <code>nxt</code>.</p>

<h3>Example</h3>
<pre><code>pipe = Pipeline(Terminal("api"))

pipe.use(TagMiddleware("outer"))
# returns pipe

pipe.names()
# "outer"

pipe.handle("hi")
# "&lt;outer&gt;api:hi&lt;/outer&gt;"</code></pre>
`

export const middlewarePipeline: Problem = {
  slug: 'middleware-pipeline',
  title: 'Middleware Pipeline',
  difficulty: 'Medium',
  budgetMinutes: 40,
  category: 'pattern',
  group: 'pluggable',
  topics: ['Middleware', 'Composition', 'Closures', 'Open closed principle'],
  oopFocus: [
    'Wrap the rest of a system rather than passing along to it',
    'Fold a list of layers into one callable',
    'Let a layer decide whether the rest of the pipeline runs at all',
  ],
  summary:
    'Fold a stack of middleware around a handler so each layer runs on the way in and on the way out, and any layer can stop the request.',
  description,
  levels: [],
  hints: [
    'Build the chain from the inside out. Start with the terminal, then wrap it in the last middleware, then the one before it.',
    '`reversed()` over your layer list is what makes the first one added end up outermost.',
    'Do not build the wrappers with a lambda that reads the loop variable. Every wrapper would capture the same final value. Pass the next call into a small named function instead.',
    'A layer that returns without calling `nxt` needs no special support from you. It just does not call the function you handed it.',
    'Build the chain when `handle` runs, not when `use` runs, so a layer added later is included.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Is this Chain of Responsibility?</strong> No, and saying why earns the point. A chain link hands the request on and is done. A middleware wraps the remainder, so it gets control back. That is Decorator applied to a call rather than to an object.</li>
  <li><strong>Which end does the first registered layer sit at?</strong> Ask. Outermost is the convention every framework uses, and it is the one that makes reading the registration list match the order things happen.</li>
  <li><strong>May a layer stop the request?</strong> Yes, and that is most of the value. Auth and cache are both just layers that sometimes do not call next.</li>
  <li><strong>Is the chain built once or per request?</strong> Per request here, so a layer added later takes effect. Building it once in the constructor is a real alternative and is faster; say which you chose.</li>
  <li><strong>Can a layer appear twice?</strong> Yes. Nothing about the design forbids it, and a stateful layer like the cache then shares its state across both positions.</li>
</ul>

<h3>What kind of problem is this</h3>
<ul>
  <li><strong>Decorator over a function.</strong> Each layer takes "the rest of the pipeline" as a value and returns a new "rest of the pipeline" with itself in front.</li>
  <li>The fold is the idea: a list of layers plus a terminal collapses into one callable. Once you see that, the implementation is four lines.</li>
  <li>It is also the cleanest example of open for extension there is. Every new behaviour is a new class with two members, and the pipeline never changes.</li>
</ul>

<h3>The fold, inside out</h3>
<pre><code>def handle(self, request):
    call = self._terminal.handle
    for middleware in reversed(self._middleware):
        call = self._link(middleware, call)
    return call(request)

@staticmethod
def _link(middleware, nxt):
    return lambda request: middleware.handle(request, nxt)</code></pre>
<ul>
  <li><code>call</code> starts as the innermost thing and grows outward. After the loop it is the whole pipeline, as one function of one argument.</li>
  <li><code>reversed</code> is what puts the first registered layer on the outside. Drop it and the pipeline runs backwards, which still works and is wrong.</li>
  <li><code>_link</code> being a separate function is not style. Writing <code>call = lambda request: middleware.handle(request, call)</code> inside the loop captures the <em>variables</em> <code>middleware</code> and <code>call</code>, not their values, so every layer would end up pointing at the last one and calling itself forever.</li>
</ul>

<h3>Stopping the request needs no support</h3>
<pre><code>class AuthMiddleware:
    def handle(self, request, nxt):
        if self._token not in request:
            return '401'
        return nxt(request)</code></pre>
<ul>
  <li><code>nxt</code> is an ordinary function. Not calling it is how a layer short circuits, and the pipeline never has to know that happened.</li>
  <li>That is why there is no <code>stop()</code> or <code>abort</code> flag anywhere in the design. Control flow is the mechanism.</li>
  <li>The cache is the same shape with a different question. Once you see auth and cache as one idea, the pattern has landed.</li>
</ul>

<h3>Why order changes the answer</h3>
<ul>
  <li><code>auth</code> then <code>cache</code>: a refused request never reaches the cache, so nothing is stored for it.</li>
  <li><code>cache</code> then <code>auth</code>: a stored response is served before auth ever runs, so a request that would now be refused still gets an answer. That is a real security bug, and it is a middleware ordering bug rather than a code bug.</li>
  <li><code>rewrite</code> in front of <code>cache</code> caches the rewritten request; behind it, the cache keys on the original. Same layers, different cache keys.</li>
  <li>This is the argument for making the registration order explicit and visible, which is what <code>names()</code> is for.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>use</code>: O(1).</li>
  <li><code>handle</code>: O(k) to fold k layers, plus whatever the layers themselves do. Rebuilding the chain per request is that O(k); building it once in the constructor trades that for a chain that cannot change.</li>
  <li>Call depth is O(k), one Python frame per layer. Thirty layers is nothing; thirty thousand would be a stack overflow, which is the honest limit of the recursive shape.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Building the wrappers with a lambda that closes over the loop variable, which gives every layer the same next and recurses forever.</li>
  <li>Folding in the wrong direction, so the first registered layer ends up innermost.</li>
  <li>Calling <code>nxt</code> before deciding, so a short circuiting layer runs the rest of the pipeline anyway and then throws the answer away.</li>
  <li>Passing the original request to <code>nxt</code> after rewriting it, so the rewrite silently does nothing.</li>
  <li>Type checking a layer to see whether it is "the auth one", which breaks the moment the judge supplies its own.</li>
  <li>Giving the terminal a <code>nxt</code> parameter it cannot use, instead of letting it be the one thing with a different shape.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Error handling.</strong> A layer that wraps <code>nxt</code> in a try and turns an exception into a 500 response is the same shape again, and it has to be outermost to catch anything.</li>
  <li><strong>Async.</strong> When <code>nxt</code> returns a future, every layer has to await it, and a layer that forgets breaks the whole pipeline silently.</li>
  <li><strong>Per route pipelines.</strong> Sharing outer layers and branching on inner ones turns the list into a tree, which is how routers are built.</li>
  <li><strong>Request objects.</strong> A string is enough here. A real pipeline carries headers and a mutable context, and then whether a layer may edit it in place becomes the design question.</li>
  <li><strong>Building the chain once.</strong> Caching the folded callable is an easy win and makes the pipeline immutable after first use. Worth naming that trade rather than assuming it.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./middleware-pipeline.tests.json').then((module) => module.default as TestCase[]),
}
