import type { Problem, TestCase } from '../types'
import referencePython from './middleware-pipeline.reference.py?raw'
import runnerPython from './middleware-pipeline.runner.py?raw'
import starterPython from './middleware-pipeline.starter.py?raw'

const description = `
<p>Design a middleware pipeline. A request passes through a stack of middleware on its way to a handler, and the response passes back out through the same stack in reverse. A middleware wraps the rest of the pipeline, so it runs code on the way in and again on the way out.</p>

<h3>The middleware contract</h3>
<pre><code>name: str
def handle(self, request: str, nxt) -> str</code></pre>
<p><code>nxt(request) -&gt; str</code> runs the rest of the pipeline. A middleware may call it, call it with a changed request, or never call it at all.</p>

<h3>Pipeline</h3>
<pre><code>Pipeline(terminal)
def use(self, middleware) -> Pipeline
def names(self) -> str
def handle(self, request: str) -> str</code></pre>
<ul>
  <li><code>Pipeline(terminal)</code> takes the innermost handler. A terminal has <code>handle(request) -&gt; str</code> with no <code>nxt</code>, because nothing sits behind it.</li>
  <li><code>use(middleware)</code> adds a layer and returns the pipeline, so calls chain. The first one added is the outermost.</li>
  <li><code>names()</code> returns the layer names joined by a space, outermost first, or <code>'-'</code> when there are none.</li>
  <li><code>handle(request)</code> runs the request through every layer and returns the response.</li>
</ul>

<h3>The terminal and the four middleware</h3>
<ul>
  <li><code>Terminal(prefix)</code> returns <code>'prefix:request'</code>. Its <code>name</code> is <code>'terminal'</code>, and it is never one of the layers.</li>
  <li><code>TagMiddleware(tag)</code> takes its <code>name</code> from the tag and returns <code>'&lt;tag&gt;' + inner + '&lt;/tag&gt;'</code>, so it changes the response as well as passing the request on.</li>
  <li><code>AuthMiddleware(token)</code> returns <code>'401'</code> without calling <code>nxt</code> when the token is not in the request. Otherwise it passes the request through untouched.</li>
  <li><code>RewriteMiddleware(find, replace)</code> replaces every occurrence in the request before passing it on, and leaves the response alone.</li>
  <li><code>CacheMiddleware()</code> returns a stored response for a request it has already seen, without calling <code>nxt</code> again. It keeps <code>hits</code> and <code>misses</code> counters, which the judge reads directly.</li>
</ul>

<h3>Layer order</h3>
<p>With <code>use(a)</code> then <code>use(b)</code>, a request reaches <code>a</code> first, then <code>b</code>, then the terminal, and the response comes back out through <code>b</code> then <code>a</code>.</p>
<p>Auth in front of cache refuses a request before anything is stored. Cache in front of auth can serve a stored response to a request that would now be refused. Both arrangements are legal, and they behave differently.</p>

<h3>Extensibility requirement</h3>
<p>The judge adds middleware it wrote itself, including one that never calls <code>nxt</code>. It inherits from nothing in the starter and has exactly <code>name</code> and <code>handle</code>. A pipeline that names a concrete middleware, or reaches for anything else on a layer, fails those cases.</p>

<h3>Output format</h3>
<pre><code>Terminal       -> f'{prefix}:{request}'
TagMiddleware  -> f'&lt;{tag}&gt;{inner}&lt;/{tag}&gt;'
AuthMiddleware -> '401' when the token is missing
names          -> names joined by ' ', else '-'</code></pre>

<h3>Constraints</h3>
<ul>
  <li>Requests and responses are plain strings.</li>
  <li>An empty pipeline hands the request straight to the terminal.</li>
  <li>A layer may be added to two pipelines, and may appear twice in one.</li>
</ul>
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
