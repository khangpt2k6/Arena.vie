import type { Problem, TestCase } from '../types'
import referencePython from './circuit-breaker.reference.py?raw'
import runnerPython from './circuit-breaker.runner.py?raw'
import starterPython from './circuit-breaker.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement a price reader that stops calling a failing service for a while,
serves the last known price instead, and tries the service again after a
cooldown.</p>

<p>You are given an API client by the test harness. You must use this client as-is:</p>

<pre><code>client.get(path)   # returns (status, body)
client.now()       # returns the current simulated time in seconds</code></pre>

<p>HTTP failures are returned through <code>status</code>; <code>client.get()</code>
does not raise exceptions for HTTP errors.</p>

<p>Implement the following classes:</p>

<pre><code>class CircuitBreaker:
    def __init__(self, failure_threshold, cooldown)
    def state(self, now) -&gt; str
    def allow(self, now) -&gt; bool
    def record_success(self) -&gt; None
    def record_failure(self, now) -&gt; None


class PriceService:
    def __init__(self, client, breaker)
    def price(self, sku) -&gt; int | None</code></pre>

<h3>API</h3>
<pre><code>GET /prices/&lt;sku&gt;</code></pre>
<p>Response:</p>
<pre><code>{"sku": str, "price": int}</code></pre>
<p>A <strong>failure</strong> is a response with status <code>500</code> or
higher. Any other non-200 status (for example <code>404</code> or
<code>429</code>) is not a failure.</p>

<h3>Breaker states</h3>
<p>The breaker is in one of three states: <code>"closed"</code>,
<code>"open"</code> or <code>"half_open"</code>. It starts closed.</p>
<ul>
  <li><strong>closed</strong>: requests are sent. The breaker counts consecutive failures. A success resets the count to 0. When the count reaches <code>failure_threshold</code>, the breaker opens at that time.</li>
  <li><strong>open</strong>: no requests are sent.</li>
  <li><strong>half_open</strong>: the breaker opened at time <code>t</code> and now <code>now &gt;= t + cooldown</code>. The next request is sent as a trial. If it succeeds, the breaker closes and the count is 0. If it fails, the breaker opens again from the current time.</li>
</ul>
<p>A response that is neither a success nor a failure does not change the
breaker.</p>

<h3>CircuitBreaker</h3>
<ul>
  <li><code>state(now)</code> returns the state at time <code>now</code>.</li>
  <li><code>allow(now)</code> returns <code>False</code> when the state is open, otherwise <code>True</code>.</li>
  <li><code>record_success()</code> records a <code>200</code> response.</li>
  <li><code>record_failure(now)</code> records a failure at time <code>now</code>.</li>
</ul>

<h3>PriceService.price(sku)</h3>
<p>Return the price for <code>sku</code>.</p>
<p>Requirements:</p>
<ul>
  <li>If the breaker does not allow a request, return the last price received for <code>sku</code>, or <code>None</code> if there is none. Make no request.</li>
  <li>Otherwise call <code>GET /prices/&lt;sku&gt;</code>.</li>
  <li><code>200</code>: record a success, remember the price for <code>sku</code>, and return it.</li>
  <li>Failure: record a failure, then return the last price received for <code>sku</code>, or <code>None</code>.</li>
  <li>Any other status: return <code>None</code>. Do not change the breaker.</li>
  <li>All skus share one breaker.</li>
</ul>

<h3>Important</h3>
<p>The tests verify:</p>
<ol>
  <li>The returned prices and the breaker state</li>
  <li>Every request sent, with the time it was sent</li>
</ol>
<p>Sending a request while the breaker is open fails the test, even when the
returned price is right.</p>
<p>The test client provides only a fixed number of scripted responses. Making an
unexpected extra request raises an error.</p>

<h3>Example</h3>
<pre><code>breaker = CircuitBreaker(failure_threshold=2, cooldown=10)
service = PriceService(client, breaker)

service.price("a")    # t=0 200 -&gt; 100
service.price("a")    # t=0 503 -&gt; 100 (last price), 1 failure
service.price("a")    # t=0 503 -&gt; 100, 2 failures, the breaker opens
breaker.state(0)      # "open"
service.price("a")    # no request -&gt; 100

# 10 seconds pass
breaker.state(10)     # "half_open"
service.price("a")    # t=10 200 -&gt; 110, the breaker closes
breaker.state(10)     # "closed"</code></pre>
`

export const circuitBreaker: Problem = {
  slug: 'circuit-breaker',
  title: 'Circuit Breaker',
  difficulty: 'Medium',
  budgetMinutes: 40,
  category: 'integration',
  group: 'integration',
  topics: ['Resilience', 'State machine', 'Fallback'],
  oopFocus: [
    'Deriving a state from facts instead of storing a label that can go stale',
    'Keeping the failure policy out of the code that reads prices',
    'Degrading to a cached value instead of failing',
  ],
  summary: 'Stop calling a failing price service, serve the last good price, and retry after a cooldown.',
  description,
  levels: [],
  hints: [
    'The breaker needs two fields: the consecutive failure count and the time it opened, or None.',
    'half_open does not need its own field. It is "opened, and the cooldown has passed".',
    'PriceService asks allow before every request and reports the result after it. It never looks at the count.',
    'A 404 says the sku is unknown, not that the service is down. It should not move the breaker either way.',
  ],
  editorial: `
<p><code>CircuitBreaker</code> answers one question, may I call now, and is
told what happened after each call. <code>PriceService</code> does the
request and the fallback. Neither knows the other's rules.</p>

<h3>No stored state label</h3>
<p>The reference stores the failure count and the time the breaker opened, and
computes the state from those and <code>now</code>. Storing
<code>"open"</code> as a string would need something to flip it to
<code>"half_open"</code> when the cooldown ends, and nothing runs between
calls. Computing it on read has no timer to forget.</p>

<h3>A failed trial</h3>
<p>While the breaker is open nothing is sent, so the only failure that can be
recorded while it has an open time is the half open trial. That failure moves
the open time to now, which restarts the full cooldown.</p>

<h3>What counts as a failure</h3>
<p>A breaker protects callers from a service that is down. A <code>404</code>
or a <code>429</code> comes from a service that is up and answering, so
counting them would open the breaker for the wrong reason.</p>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./circuit-breaker.tests.json').then((module) => module.default as TestCase[]),
}
