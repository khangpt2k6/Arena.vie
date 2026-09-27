import type { Problem, TestCase } from '../types'
import referencePython from './rate-limited-uploader.reference.py?raw'
import runnerPython from './rate-limited-uploader.runner.py?raw'
import starterPython from './rate-limited-uploader.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement an uploader that sends items to a rate limited API as fast as the
limit allows, without ever being rejected, and stops at a deadline.</p>

<p>You are given an API client by the test harness. You must use this client as-is:</p>

<pre><code>client.put(path)        # returns (status, body)
client.now()            # returns the current simulated time in seconds
client.sleep(seconds)   # advances simulated time</code></pre>

<p>HTTP failures are returned through <code>status</code>; <code>client.put()</code>
does not raise exceptions for HTTP errors.</p>

<p>Implement the following classes:</p>

<pre><code>class TokenBucket:
    def __init__(self, capacity, refill_seconds)
    def wait_time(self, now) -&gt; int
    def take(self, now) -&gt; None


class Uploader:
    def __init__(self, client, bucket)
    def upload(self, item_ids, deadline) -&gt; list[str]</code></pre>

<p>The harness creates the bucket with the same <code>capacity</code> and
<code>refill_seconds</code> as the server and passes it to
<code>Uploader</code>.</p>

<h3>API</h3>
<p>Upload one item:</p>
<pre><code>PUT /items/&lt;item_id&gt;</code></pre>
<ul>
  <li><code>200</code>: the item is uploaded.</li>
  <li><code>503</code>: the server is busy. The request may be retried.</li>
  <li>Any other status: the item is rejected.</li>
</ul>

<h3>Rate limit</h3>
<p>The server uses a token bucket:</p>
<ul>
  <li>The bucket holds at most <code>capacity</code> tokens. It is full at time 0.</li>
  <li>At every multiple of <code>refill_seconds</code> (at <code>refill_seconds</code>, <code>2 * refill_seconds</code>, ...), one token is added, unless the bucket is full.</li>
  <li>Every request uses one token, whatever its status.</li>
  <li>A request sent when the bucket is empty is rejected with <code>429</code>.</li>
</ul>
<p>Example with <code>capacity = 1</code> and <code>refill_seconds = 5</code>:
a request at time 7 uses the token. The next token arrives at time 10, not at
time 12.</p>

<h3>TokenBucket</h3>
<p>A copy of the server's bucket, kept on the client.</p>
<ul>
  <li><code>wait_time(now)</code> returns how many seconds from <code>now</code> until a token is available. Return <code>0</code> if one is available now.</li>
  <li><code>take(now)</code> uses one token. It is only called when <code>wait_time(now)</code> is <code>0</code>.</li>
</ul>

<h3>Uploader.upload(item_ids, deadline)</h3>
<p>Upload the items in the given order and return the ids that were uploaded,
in order.</p>
<p>Requirements:</p>
<ul>
  <li>Before every request, including retries, ask the bucket for <code>wait_time(client.now())</code>.</li>
  <li>If <code>client.now() + wait</code> is greater than <code>deadline</code>, stop immediately and return the ids uploaded so far. Do not sleep.</li>
  <li>Otherwise call <code>client.sleep(wait)</code> if <code>wait</code> is greater than 0, call <code>take</code>, and send the request.</li>
  <li><code>200</code>: add the id to the result and move to the next item.</li>
  <li><code>503</code>: retry the same item. Each item gets at most <strong>3 attempts</strong> in total. After 3 failed attempts, skip it and move to the next item.</li>
  <li>Any other status: skip the item. Do not retry.</li>
  <li><code>deadline</code> is an absolute simulated time. A request sent exactly at <code>deadline</code> is allowed.</li>
  <li>The same <code>Uploader</code> can be used for several uploads. The bucket keeps its state between them.</li>
</ul>

<h3>Important</h3>
<p>The tests verify:</p>
<ol>
  <li>The returned ids</li>
  <li>Every request sent, with the time it was sent</li>
  <li>The simulated time when <code>upload</code> returns</li>
</ol>
<p>A <code>429</code> in the request list always fails the test. Waiting
longer than needed also fails, because the request times are wrong.</p>

<h3>Example</h3>
<p><code>capacity = 2</code>, <code>refill_seconds = 5</code>:</p>
<pre><code>uploader = Uploader(client, TokenBucket(2, 5))

uploader.upload(["a", "b", "c", "d"], deadline=100)
# t=0  PUT /items/a -&gt; 200
# t=0  PUT /items/b -&gt; 200
# t=5  PUT /items/c -&gt; 200
# t=10 PUT /items/d -&gt; 200
# returns ["a", "b", "c", "d"]</code></pre>
<p>With <code>deadline=7</code>, the request for <code>"d"</code> would be sent
at time 10, so <code>upload</code> returns <code>["a", "b", "c"]</code> at time 5.</p>
`

export const rateLimitedUploader: Problem = {
  slug: 'rate-limited-uploader',
  title: 'Rate Limited Uploader',
  difficulty: 'Medium',
  budgetMinutes: 45,
  category: 'integration',
  group: 'integration',
  topics: ['Rate limiting', 'Token bucket', 'Deadlines'],
  oopFocus: [
    'Mirroring a server rule in its own class so the caller never guesses',
    'One place that decides whether a request may go now, later or never',
    'Keeping state that must survive between calls in the object that owns it',
  ],
  summary: 'Push items through a token bucket rate limit with zero 429s, retries on 503, and a hard deadline.',
  description,
  levels: [],
  hints: [
    'TokenBucket needs the token count and the last multiple of refill_seconds it has counted.',
    'Refill lazily: when wait_time or take is called, add the tokens for every multiple passed since last time.',
    'The next token after an empty bucket arrives at the next multiple of refill_seconds after now.',
    'Write one private helper that waits for a token or says the deadline is in the way. Both first attempts and retries go through it.',
  ],
  editorial: `
<p>The server's rule is fixed and written down, so the client can copy it
exactly. That copy is <code>TokenBucket</code>. <code>Uploader</code> never
does rate limit arithmetic: it asks how long to wait, checks that against the
deadline, and sends.</p>

<h3>Lazy refill</h3>
<p>Nothing runs between calls, so the bucket cannot add a token when a token is
due. It catches up instead: on every call it works out how many multiples of
<code>refill_seconds</code> have passed since the last one it counted, adds
that many tokens, and caps at capacity.</p>

<h3>Multiples, not intervals</h3>
<p>Tokens arrive at fixed moments, not a fixed time after the last request. A
solution that sleeps <code>refill_seconds</code> after running out gets the
first example right and the idle cases wrong, because a request at time 7
waits for time 10, not 12.</p>

<h3>One gate for every request</h3>
<p>The reference sends first attempts and retries through the same
<code>_acquire</code> helper, so a retry costs a token and respects the
deadline for free. Handling retries on a separate path is where 429s and
deadline overruns come from.</p>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./rate-limited-uploader.tests.json').then((module) => module.default as TestCase[]),
}
