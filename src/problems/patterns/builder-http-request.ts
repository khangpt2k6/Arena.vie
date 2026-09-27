import type { Problem, TestCase } from '../types'
import referencePython from './builder-http-request.reference.py?raw'
import runnerPython from './builder-http-request.runner.py?raw'
import starterPython from './builder-http-request.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement a builder that collects the parts of an HTTP request one call at a
time, checks them once in <code>build()</code>, and returns a finished
<code>Request</code> that no later call can change.</p>

<p>Implement the following classes:</p>

<pre><code>class RequestBuilder:
    def __init__(self, base_url)
    def method(self, verb) -&gt; RequestBuilder
    def path(self, segment) -&gt; RequestBuilder
    def query(self, key, value) -&gt; RequestBuilder
    def header(self, name, value) -&gt; RequestBuilder
    def body(self, text) -&gt; RequestBuilder
    def build(self) -&gt; Request


class Request:
    @property
    def method(self) -&gt; str
    @property
    def url(self) -&gt; str
    @property
    def headers(self) -&gt; dict[str, str]
    @property
    def body(self) -&gt; str | None
    def render(self) -&gt; str</code></pre>

<p>Only <code>build()</code> creates a <code>Request</code>. The tests never
construct one directly, so its constructor is up to you.</p>

<h3>URL</h3>
<ul>
  <li>The url is the base url, then <code>'/'</code> and the path segments joined with <code>'/'</code>, then <code>'?'</code> and the query parameters joined with <code>'&amp;'</code>. Each parameter is written as <code>key=value</code>.</li>
  <li>With no segments there is no <code>'/'</code> after the base. With no query parameters there is no <code>'?'</code>.</li>
  <li>Nothing is percent encoded.</li>
</ul>
<p>For example, base <code>'https://api.test'</code>, segment <code>'search'</code>
and the parameters <code>tag=red</code>, <code>page=2</code>, <code>tag=blue</code>
give <code>'https://api.test/search?tag=red&amp;page=2&amp;tag=blue'</code>.</p>

<h3>Header names</h3>
<p>A header name is stored in canonical form: split it on <code>'-'</code>, write
each part with its first letter uppercase and the rest lowercase, and join the
parts with <code>'-'</code>. <code>'content-type'</code> and
<code>'CONTENT-TYPE'</code> both become <code>'Content-Type'</code>.
<code>'x-trace-id'</code> becomes <code>'X-Trace-Id'</code>.</p>

<h3>RequestBuilder(base_url)</h3>
<p>Create a builder for <code>base_url</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Store the base url with any trailing slashes removed. <code>'https://api.test/'</code> becomes <code>'https://api.test'</code>.</li>
  <li>The verb starts as <code>'GET'</code>. There are no segments, no query parameters, no headers and no body.</li>
</ul>

<h3>RequestBuilder.method(verb)</h3>
<p>Set the verb and return the builder itself.</p>
<p>Requirements:</p>
<ul>
  <li>Store <code>verb</code> in uppercase. <code>'post'</code> becomes <code>'POST'</code>.</li>
  <li>Do not check the verb here. <code>build()</code> checks it.</li>
</ul>

<h3>RequestBuilder.path(segment)</h3>
<p>Append a path segment and return the builder itself.</p>
<p>Requirements:</p>
<ul>
  <li>Remove leading and trailing slashes from <code>segment</code>, then append it. <code>'/v1/'</code> adds <code>'v1'</code>.</li>
  <li>A segment that is empty after this is ignored. <code>'/'</code> adds nothing.</li>
</ul>

<h3>RequestBuilder.query(key, value)</h3>
<p>Append a query parameter and return the builder itself.</p>
<p>Requirements:</p>
<ul>
  <li>Parameters keep the order they were added.</li>
  <li>The same key may be added more than once. Every pair is kept.</li>
</ul>

<h3>RequestBuilder.header(name, value)</h3>
<p>Set a header and return the builder itself.</p>
<p>Requirements:</p>
<ul>
  <li>Store <code>value</code> under the canonical form of <code>name</code>.</li>
  <li>A later value for the same canonical name replaces the earlier one.</li>
</ul>

<h3>RequestBuilder.body(text)</h3>
<p>Set the body and return the builder itself.</p>
<p>Requirements:</p>
<ul>
  <li>A later call replaces the earlier body.</li>
</ul>

<h3>RequestBuilder.build()</h3>
<p>Return a new <code>Request</code> made from the builder's current state.</p>
<p>Requirements:</p>
<ul>
  <li>If the verb is not one of <code>'GET'</code>, <code>'POST'</code>, <code>'PUT'</code>, <code>'PATCH'</code> or <code>'DELETE'</code>, raise <code>ValueError('unsupported method: FETCH')</code> with the uppercase verb.</li>
  <li>Otherwise, if a body is set and the verb is <code>'GET'</code> or <code>'DELETE'</code>, raise <code>ValueError('body not allowed on GET')</code> with the verb.</li>
  <li>The request holds copies of the builder's state. Changing the builder after <code>build()</code> does not change a request that was already built.</li>
  <li><code>build()</code> may be called any number of times. It does not reset the builder.</li>
</ul>

<h3>Request properties</h3>
<p>All four are read only properties, read without parentheses, for example <code>request.url</code>.</p>
<ul>
  <li><code>method</code>: the uppercase verb.</li>
  <li><code>url</code>: the finished url.</li>
  <li><code>headers</code>: a dict of canonical name to value, <code>{}</code> when there are none. Each read returns a new copy, so writing to the returned dict does not change the request.</li>
  <li><code>body</code>: the body string, or <code>None</code> when no body was set.</li>
</ul>

<h3>Request.render()</h3>
<p>Return the request as one string. The lines are joined with
<code>'\\n'</code> and there is no trailing newline.</p>
<p>Requirements:</p>
<ul>
  <li>The first line is <code>'&lt;METHOD&gt; &lt;url&gt;'</code>, for example <code>'POST https://api.test/v1?page=2'</code>.</li>
  <li>Then one line <code>'&lt;Name&gt;: &lt;value&gt;'</code> per header, sorted by name.</li>
  <li>When a body is set: an empty line, then the body.</li>
  <li>When no body is set, there is no empty line.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li>Every argument is a <code>str</code>. A query value such as <code>'2'</code> is written out as <code>'2'</code>.</li>
</ul>

<h3>Important</h3>
<p>The tests read <code>method</code>, <code>url</code>, <code>headers</code>,
<code>body</code> and <code>render()</code> of built requests and compare them
exactly. They compare the message of every <code>ValueError</code> raised by
<code>build()</code>. One test chains setters in a single expression, so every
setter must return the builder.</p>
<p>A request that keeps a reference to the builder's own list or dict changes
when the builder changes. The tests build twice from one builder, change the
builder in between, and check that the first request is unchanged. They also
write into the dict returned by <code>headers</code> and check that the request
is unchanged.</p>

<h3>Example</h3>
<pre><code>b = RequestBuilder('https://api.test')
b.method('post')
b.path('v1')
b.query('page', '2')
b.header('accept', 'application/json')
b.body('{"item": 7}')
request = b.build()

request.url        # 'https://api.test/v1?page=2'
request.headers    # {'Accept': 'application/json'}
request.render()   # 'POST https://api.test/v1?page=2\\nAccept: application/json\\n\\n{"item": 7}'</code></pre>
`

export const builderHttpRequest: Problem = {
  slug: 'builder-http-request',
  title: 'Builder: HTTP Request',
  difficulty: 'Medium',
  budgetMinutes: 35,
  category: 'pattern',
  group: 'invariants',
  topics: ['Builder', 'Immutability', 'Fluent API'],
  oopFocus: [
    'Separate assembling an object from the object itself',
    'Validate once, at the moment the product is created',
    'Hand out copies so a product cannot be mutated from outside',
  ],
  summary:
    'Assemble an HTTP request through a fluent builder, validate at build time, and return a product that cannot change afterwards.',
  description,
  levels: [],
  hints: [
    'Return self from every setter. Without that the chained call in the tests raises AttributeError on None.',
    'Canonicalizing a header name is splitting on the hyphen and capitalizing each piece.',
    'build() must copy the header dict. Handing the live dict over is the bug the reuse test is looking for.',
    'The headers property has to copy too, otherwise a caller who edits the returned dict edits the request.',
    'Keep the url assembled inside build, not accumulated as a string across calls. Repeated query keys are easier that way.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Is the product immutable?</strong> Yes. That is the reason a builder exists at all rather than a constructor with eight optional arguments.</li>
  <li><strong>Can a builder be reused after build?</strong> Yes, and a request already built must not change. This is the single hardest requirement here.</li>
  <li><strong>When is validation allowed to fail?</strong> Only at build. Setting a body and then switching to POST is a legal sequence.</li>
  <li><strong>Are header names case-sensitive?</strong> No. They canonicalise, and the last write for a name wins.</li>
  <li><strong>Can a query key repeat?</strong> Yes, so query parameters are a list of pairs, not a dict.</li>
  <li><strong>Do we percent encode?</strong> Not here. Ask, because in production the answer is always yes.</li>
</ul>

<h3>What kind of problem is this</h3>
<ul>
  <li>An object with many optional parts, a few cross field rules, and a need to be frozen once assembled. That is <strong>Builder</strong>.</li>
  <li>The pattern is not the fluent chaining. The chaining is ergonomics. The pattern is the boundary between a mutable assembler and an immutable product.</li>
  <li>A telescoping constructor is the thing being replaced: <code>Request(method, base, path, query, headers, body)</code> with five defaults is unreadable at the call site and impossible to validate incrementally.</li>
</ul>

<h3>Entities and who owns what</h3>
<table>
  <tr><th>Class</th><th>Owns</th><th>Answers</th></tr>
  <tr><td>RequestBuilder</td><td>base, verb, segments, query pairs, headers, body</td><td>collect parts, validate once, hand over a product</td></tr>
  <tr><td>Request</td><td>a frozen method, url, headers copy and body</td><td>what am I, and how do I render</td></tr>
</table>
<p>The builder is allowed to be half finished and contradictory. The product is not. Every rule that could be violated lives on the builder side of that line.</p>

<h3>The thinking process, in order</h3>
<ol>
  <li>List the parts and mark which are optional. Optional parts are what make a constructor unusable.</li>
  <li>Give every setter the same shape: mutate, then return self.</li>
  <li>Decide where the url is assembled. Building it incrementally as segments arrive makes the query string impossible to place, so assemble it in build.</li>
  <li>Write build as validate, then snapshot, then construct.</li>
  <li>Ask what happens if the caller edits the dict that <code>headers</code> returned. Copy on the way out too.</li>
</ol>

<h3>The code that carries the idea</h3>
<pre><code>def build(self):
    if self._method not in SUPPORTED_METHODS:
        raise ValueError('unsupported method: ' + self._method)
    if self._body is not None and self._method in BODYLESS_METHODS:
        raise ValueError('body not allowed on ' + self._method)
    # Snapshot, so later calls on this builder cannot reach the product.
    return Request(self._method, self._url(), self._headers, self._body)</code></pre>
<ul>
  <li><code>Request.__init__</code> does <code>dict(headers)</code> and the <code>headers</code> property returns <code>dict(self._headers)</code>. Copy in, copy out, and neither side can reach the other.</li>
  <li>Both validation rules involve two fields at once, which is exactly why they cannot live in a setter.</li>
  <li>Every setter ends in <code>return self</code>. Missing it in one setter out of six produces an <code>AttributeError</code> on None at precisely that link in the chain.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li>Setters: O(1) each, except <code>header</code> which is O(len(name)) for canonicalisation.</li>
  <li><code>build</code>: O(s + q + h) to assemble the url and copy the headers.</li>
  <li><code>render</code>: O(h log h) for the header sort, which is what makes the output stable.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Forgetting <code>return self</code> in one setter. The chain fails there and nowhere else, which makes it a slow bug to find.</li>
  <li>Storing query parameters in a dict, which silently drops a repeated key.</li>
  <li>Handing the live header dict to the product, so building twice gives two views of one object.</li>
  <li>Validating inside a setter, which rejects the legal sequence of setting a body and then choosing POST.</li>
  <li>Concatenating the url as segments arrive, which leaves nowhere correct to put the query string.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Required fields.</strong> If a base url were mandatory, does the builder refuse to construct or does build refuse? A typed step builder can make it a compile time error in a language that has one.</li>
  <li><strong>Copy on write.</strong> A <code>to_builder</code> on the product gives you cheap variants of an existing request, which is how most real HTTP clients work.</li>
  <li><strong>Thread safety.</strong> The product is immutable and therefore free to share. The builder is not, and saying that distinction out loud scores well.</li>
  <li><strong>Encoding.</strong> Percent encoding, duplicate slash handling and internationalised hosts all live in the url assembly step, which is why it belongs in one method.</li>
</ul>
`,
  classMap: {
    nodes: [
      {
        name: 'RequestBuilder',
        owns: [
          'the half built parts',
          'the defaults nobody set'
        ],
        answers: [
          'what have I got so far',
          'is this enough to build'
        ]
      },
      {
        name: 'Request',
        owns: [
          'a finished method, url, headers and body'
        ],
        answers: [
          'what do I look like on the wire'
        ]
      }
    ],
    edges: [
      {
        from: 'RequestBuilder',
        to: 'Request',
        label: 'builds 1'
      }
    ],
    flows: {
      build: [
        'RequestBuilder',
        'Request'
      ],
      render: [
        'Request'
      ]
    }
  },
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./builder-http-request.tests.json').then((module) => module.default as TestCase[]),
}
