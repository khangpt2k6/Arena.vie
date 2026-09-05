import type { Problem, TestCase } from '../types'
import cases from './builder-http-request.tests.json'
import referencePython from './builder-http-request.reference.py?raw'
import runnerPython from './builder-http-request.runner.py?raw'
import starterPython from './builder-http-request.starter.py?raw'

const description = `
<p>An HTTP request has a verb, a base url, path segments, query parameters, headers and maybe a body. A constructor taking all of that is unreadable, and half of it is optional. The Builder pattern is the standard answer: collect the parts one call at a time, validate once, and hand back a finished object that can no longer change.</p>

<h3>RequestBuilder</h3>
<ul>
  <li><code>RequestBuilder(base_url)</code> stores the base, with any trailing slash removed. The default verb is <code>GET</code>.</li>
  <li><code>method(verb)</code> uppercases and stores the verb.</li>
  <li><code>path(segment)</code> appends one segment, stripped of leading and trailing slashes. A segment that is empty after stripping is ignored.</li>
  <li><code>query(key, value)</code> appends a parameter. Order is kept and the same key may appear more than once.</li>
  <li><code>header(name, value)</code> stores the value under the canonical name, so <code>content-type</code> and <code>CONTENT-TYPE</code> both become <code>Content-Type</code>. The last write for a name wins.</li>
  <li><code>body(text)</code> sets the body.</li>
  <li>Every one of those returns the builder, so calls chain.</li>
  <li><code>build()</code> validates and returns a <code>Request</code>.</li>
</ul>

<h3>The url</h3>
<p>Base, then the segments joined with single slashes, then <code>?</code> and the parameters joined with <code>&amp;</code> as <code>key=value</code>. Nothing is percent encoded here. With no segments and no parameters the url is just the base.</p>

<h3>Request</h3>
<ul>
  <li><code>method</code>, <code>url</code> and <code>body</code> are read only. The body is <code>None</code> when none was set.</li>
  <li><code>headers</code> hands back a dict the caller may scribble on without reaching the request.</li>
  <li><code>render()</code> returns <code>METHOD url</code>, then one <code>Name: value</code> line per header sorted by name, and when there is a body a blank line followed by the body.</li>
</ul>

<h3>Validation, only inside build</h3>
<ul>
  <li>A verb outside <code>GET POST PUT PATCH DELETE</code> raises <code>ValueError('unsupported method: FETCH')</code>.</li>
  <li>A body on <code>GET</code> or <code>DELETE</code> raises <code>ValueError('body not allowed on GET')</code>.</li>
</ul>
<p>The setters never raise. A half configured builder is a normal state, and it only has to make sense at the moment you ask for the product.</p>

<h3>The deciding requirement</h3>
<p>Build twice from one builder, change the builder in between, and the first request must be exactly what it was. A builder that hands its own lists and dicts to the product fails this.</p>
`

export const builderHttpRequest: Problem = {
  slug: 'builder-http-request',
  title: 'Builder: HTTP Request',
  difficulty: 'Easy',
  category: 'pattern',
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
<p>Builder is easy to write and easy to get subtly wrong. The pattern is not the fluent chaining. It is the boundary between a mutable assembler and an immutable product.</p>
<h3>Two objects, two jobs</h3>
<p><code>RequestBuilder</code> is allowed to be half finished, contradictory, and edited over and over. <code>Request</code> is not. Everything that could be invalid lives on the builder, and <code>build()</code> is the one gate that says the parts now form a real request.</p>
<h3>The copy that everyone forgets</h3>
<p>If <code>build()</code> passes <code>self._headers</code> straight into the product, both objects share one dict. Set another header afterwards and a request you already built silently changes. Copy on the way in, copy on the way out, and neither side can reach the other.</p>
<h3>Why validation waits for build</h3>
<p>Setting a body and then switching to POST is a perfectly reasonable sequence. Validating inside <code>body()</code> would reject it. Rules that involve two fields belong wherever both fields are known, which is <code>build()</code>.</p>
<h3>Common traps</h3>
<ul>
  <li>Forgetting <code>return self</code> in one setter out of six. The chain fails there and nowhere else.</li>
  <li>Storing query parameters in a dict, which silently drops a repeated key.</li>
  <li>Concatenating the url as segments arrive, which makes the query string impossible to place correctly.</li>
  <li>Letting the product expose its own dict, so <code>request.headers['X'] = 1</code> mutates the request.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
