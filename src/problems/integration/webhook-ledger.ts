import type { Problem, TestCase } from '../types'
import referencePython from './webhook-ledger.reference.py?raw'
import runnerPython from './webhook-ledger.runner.py?raw'
import starterPython from './webhook-ledger.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement a ledger that keeps the current state of every order from webhook
events. Events can arrive more than once and out of order.</p>

<p>You are given an API client by the test harness. You must use this client as-is:</p>

<pre><code>client.get(path)   # returns (status, body)</code></pre>

<p>HTTP failures are returned through <code>status</code>; <code>client.get()</code>
does not raise exceptions for HTTP errors.</p>

<p>Implement the following class:</p>

<pre><code>class Ledger:
    def __init__(self, client)
    def handle(self, event) -&gt; str
    def status(self, order_id) -&gt; str | None
    def revenue(self) -&gt; int</code></pre>

<h3>Events</h3>
<p>Each event is a dict:</p>
<pre><code>{"id": str, "order_id": str, "version": int}</code></pre>
<p>An event only says that order <code>order_id</code> changed and reached
<code>version</code>. It does not contain the order itself.</p>
<p>The same event (same <code>id</code>) can be delivered more than once.
Events can arrive in any order.</p>

<h3>API</h3>
<p>Fetch the current order:</p>
<pre><code>GET /orders/&lt;order_id&gt;</code></pre>
<p>Response:</p>
<pre><code>{"id": str, "status": str, "amount": int, "version": int}</code></pre>
<p>The API may return an order that is newer or older than the event that
triggered the fetch.</p>

<h3>Ledger.handle(event)</h3>
<p>Process one event and return what happened.</p>
<p>Apply these rules in order:</p>
<ol>
  <li>If this event <code>id</code> was already recorded, return <code>"duplicate"</code>. Make no API call.</li>
  <li>If the ledger already stores this order with a version greater than or equal to the event's version, record the event <code>id</code> and return <code>"stale"</code>. Make no API call.</li>
  <li>Otherwise call <code>GET /orders/&lt;order_id&gt;</code>.</li>
  <li><code>404</code>: the order does not exist. Record the event <code>id</code> and return <code>"ignored"</code>.</li>
  <li>Any other non-200 status, or a body that is not a dict: return <code>"failed"</code>. Do <strong>not</strong> record the event <code>id</code>, so a redelivery of the same event is processed again.</li>
  <li><code>200</code>: store the fetched order if the ledger has no version of it yet, or if the fetched version is greater than the stored version. Otherwise keep the stored order. Record the event <code>id</code> and return <code>"applied"</code>.</li>
</ol>
<p>There are no retries inside <code>handle</code>. Each call makes at most one API call.</p>

<h3>Ledger.status(order_id)</h3>
<p>Return the <code>status</code> of the stored order, or <code>None</code> if
the ledger has no order with that id.</p>

<h3>Ledger.revenue()</h3>
<p>Return the sum of <code>amount</code> over every stored order whose
<code>status</code> is <code>"paid"</code>. Return <code>0</code> when there
are none.</p>

<h3>Important</h3>
<p>The tests verify:</p>
<ol>
  <li>The result of every <code>handle</code> call, and the values of <code>status</code> and <code>revenue</code></li>
  <li>The number of API calls</li>
</ol>
<p>Fetching the order for a duplicate or a stale event returns the right
state but fails the test, because the call count is wrong.</p>
<p>The test client provides only a fixed number of scripted responses. Making an
unexpected extra request raises an error.</p>

<h3>Example</h3>
<pre><code>ledger = Ledger(client)

ledger.handle({"id": "e1", "order_id": "o1", "version": 1})
# GET /orders/o1 returns created, version 1 -&gt; "applied"

ledger.handle({"id": "e2", "order_id": "o1", "version": 2})
# GET /orders/o1 returns paid, amount 500, version 2 -&gt; "applied"

ledger.handle({"id": "e2", "order_id": "o1", "version": 2})
# "duplicate", no API call

ledger.handle({"id": "e0", "order_id": "o1", "version": 1})
# "stale", no API call

ledger.status("o1")   # "paid"
ledger.revenue()      # 500</code></pre>
`

export const webhookLedger: Problem = {
  slug: 'webhook-ledger',
  title: 'Webhook Ledger',
  difficulty: 'Medium',
  budgetMinutes: 35,
  category: 'integration',
  group: 'integration',
  topics: ['Webhooks', 'Idempotency', 'Ordering'],
  oopFocus: [
    'Using a version number to make late events harmless',
    'Recording an idempotency key only once the event has a final answer',
    'Telling a permanent failure from a transient one',
  ],
  summary: 'Rebuild order state from webhook events that repeat, arrive late and sometimes fail to load.',
  description,
  levels: [],
  hints: [
    'You need two pieces of state: the stored orders by id, and the set of event ids that are done.',
    'Rules 1 and 2 decide without the API. Check them before you fetch anything.',
    'Store the version of the fetched order, not the version from the event. The fetched one can be newer.',
    'Which results should add the event id to the done set? Look at what a redelivery should do after each one.',
  ],
  editorial: `
<p>Webhooks give two guarantees and both are weak: every event arrives at
least once, and in no particular order. The ledger turns that into a correct
final state with two pieces of state.</p>

<h3>The version makes order irrelevant</h3>
<p>The stored order carries a version. Any event whose version is not newer
than what is stored cannot tell the ledger anything, so it is answered as
<code>stale</code> without a call. Because the ledger stores the version of
the order it fetched, a fetch that returns a newer order than its event
already covers the events still on their way.</p>

<h3>When to record the event id</h3>
<p>The event id goes into the done set only when the event has a final
answer: applied, stale or ignored. A <code>503</code> is not final. If the id
were recorded there, the redelivery that the sender makes exactly for this
case would be thrown away as a duplicate and the order would never load.</p>

<h3>404 against 5xx</h3>
<p>A missing order will still be missing on the next delivery, so retrying it
wastes calls. A server error might not be there next time. Treating the two
the same way is either wasteful or lossy.</p>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./webhook-ledger.tests.json').then((module) => module.default as TestCase[]),
}
