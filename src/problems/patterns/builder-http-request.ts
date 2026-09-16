import type { Problem, TestCase } from '../types'
import referencePython from './builder-http-request.reference.py?raw'
import runnerPython from './builder-http-request.runner.py?raw'
import starterPython from './builder-http-request.starter.py?raw'

const description = `
<p>Design a builder for HTTP requests. A request has a verb, a base url, path segments, query parameters, headers and possibly a body, and most of that is optional. Collect the parts one call at a time, validate once at the end, and return a finished request that can no longer change.</p>

<h3>RequestBuilder</h3>
<pre><code>RequestBuilder(base_url: str)
def method(self, verb: str) -> RequestBuilder
def path(self, segment: str) -> RequestBuilder
def query(self, key: str, value: str) -> RequestBuilder
def header(self, name: str, value: str) -> RequestBuilder
def body(self, text: str) -> RequestBuilder
def build(self) -> Request</code></pre>
<p>Every setter returns <code>self</code>, so calls chain.</p>
<ul>
  <li><code>RequestBuilder(base_url)</code> stores the base with any trailing slash removed. The default verb is <code>'GET'</code>.</li>
  <li><code>method(verb)</code> uppercases and stores the verb.</li>
  <li><code>path(segment)</code> appends one segment, stripped of leading and trailing slashes. A segment that is empty after stripping is ignored.</li>
  <li><code>query(key, value)</code> appends a parameter. Order is kept and the same key may appear more than once, so this is a list of pairs and not a dict.</li>
  <li><code>header(name, value)</code> stores under the canonical name, so <code>'content-type'</code> and <code>'CONTENT-TYPE'</code> both become <code>'Content-Type'</code>. The last write for a name wins, so this one is a dict.</li>
  <li><code>body(text)</code> sets the body.</li>
  <li><code>build()</code> returns a new <code>Request</code>. It may be called any number of times, and it neither resets nor consumes the builder.</li>
</ul>

<h3>Request</h3>
<pre><code>method: str                     # read only property
url: str                        # read only property
headers: dict[str, str]         # read only property
body: str | None                # read only property
def render(self) -> str</code></pre>
<ul>
  <li>The first four are properties, read as <code>request.method</code> and not <code>request.method()</code>.</li>
  <li><code>method</code> is the uppercase verb, and <code>url</code> is the finished url.</li>
  <li><code>body</code> is a <code>str</code>, or <code>None</code> when no body was set. It is never the empty string in that case.</li>
  <li><code>headers</code> is a <code>dict</code> of name to value, and <code>{}</code> when there are none. It hands back a copy, so a caller writing to the result does not reach the request.</li>
  <li><code>render()</code> returns one string with newlines inside it, not a list of lines: <code>'METHOD url'</code>, then one <code>'Name: value'</code> line per header sorted by name, and when there is a body a blank line followed by the body.</li>
</ul>

<h3>URL construction</h3>
<p>The base, then the segments joined with single slashes, then a question mark and the parameters joined with <code>&amp;</code> as <code>key=value</code>. Nothing is percent encoded. With no segments and no parameters, the url is just the base.</p>

<h3>Validation</h3>
<p>The setters never raise. Both checks run in <code>build</code> and nowhere else, so a half configured builder is a normal state.</p>
<ul>
  <li>A verb outside <code>'GET'</code>, <code>'POST'</code>, <code>'PUT'</code>, <code>'PATCH'</code> and <code>'DELETE'</code> raises <code>ValueError('unsupported method: FETCH')</code>.</li>
  <li>A body on <code>'GET'</code> or <code>'DELETE'</code> raises <code>ValueError('body not allowed on GET')</code>.</li>
</ul>

<h3>Extensibility requirement</h3>
<p>Build twice from one builder, change the builder in between, and the first request must be exactly what it was. A builder that hands its own lists and dicts to the product fails this.</p>

<h3>Constraints</h3>
<p>Every value here is a <code>str</code>. Query values are strings too, so a port or a page number arrives as <code>'2'</code> and is written out as <code>'2'</code> with no conversion.</p>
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
