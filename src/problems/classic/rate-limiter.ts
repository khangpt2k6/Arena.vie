import type { Problem, TestCase } from '../types'
import cases from './rate-limiter.tests.json'
import referencePython from './rate-limiter.reference.py?raw'
import runnerPython from './rate-limiter.runner.py?raw'
import starterPython from './rate-limiter.starter.py?raw'

const description = `
<p>Every API in production has a rate limiter in front of it, and the design interview always asks for the same thing: three algorithms behind one interface, and a gateway that picks between them without knowing how any of them works.</p>

<p>Every limiter answers two questions about a key at a timestamp. Timestamps are seconds as floats and never go backwards. A key is any string, and two keys never share a budget.</p>
<ul>
  <li><code>allow(key, timestamp)</code> returns True and records the request, or returns False and records nothing.</li>
  <li><code>remaining(key, timestamp)</code> returns how many requests would be allowed right now. It never consumes anything.</li>
</ul>

<h3>FixedWindow(limit, window)</h3>
<p>Time is cut into windows of fixed length starting at zero, so the window holding a timestamp is <code>int(timestamp // window)</code>. Each key gets <code>limit</code> requests per window, and the counter resets the moment the window index changes. This is the cheap one, and it lets through up to twice the limit around a seam.</p>

<h3>SlidingWindowLog(limit, window)</h3>
<p>Each key keeps the timestamps of the requests it was allowed. Before deciding, drop every entry at or older than <code>timestamp - window</code>. Allow while fewer than <code>limit</code> entries survive, and append the new timestamp when you do. An entry exactly one window old has aged out.</p>

<h3>TokenBucket(capacity, refill_per_second)</h3>
<p>Each key owns a bucket that starts full at the first timestamp it is seen. Before deciding, add <code>elapsed * refill_per_second</code> tokens, capped at the capacity. A request costs one whole token, so a bucket holding 0.97 tokens allows nothing. <code>remaining</code> is the whole number of tokens after refilling.</p>

<h3>Gateway</h3>
<ul>
  <li><code>add_rule(route, limiter)</code> attaches a limiter to a route. A second rule for the same route replaces the first.</li>
  <li><code>request(timestamp, client, route)</code> returns <code>allow</code> or <code>reject</code>. The limiter key is the client and the route joined by <code>|</code>, so one rule still gives every client its own budget. A route with no rule is always allowed.</li>
  <li><code>stats()</code> returns <code>allowed=4 rejected=1</code>, counting every request the gateway has ever seen.</li>
</ul>

<h3>The deciding requirement</h3>
<p>The judge installs its own limiter into the gateway. It inherits from nothing you wrote and implements only <code>allow</code> and <code>remaining</code>. If the gateway names a concrete limiter, or reaches for a limit or a window, those cases fail.</p>
`

export const rateLimiter: Problem = {
  slug: 'rate-limiter',
  title: 'Rate Limiter',
  difficulty: 'Medium',
  category: 'classic',
  topics: ['Rate limiting', 'Strategy', 'Time windows'],
  oopFocus: [
    'Put interchangeable algorithms behind one interface',
    'Keep per key state inside the algorithm that needs it',
    'Separate the routing decision from the limiting decision',
  ],
  summary:
    'Three rate limiting algorithms behind one interface, plus a gateway that routes requests without knowing which one it holds.',
  description,
  levels: [],
  hints: [
    'A fixed window needs the window index stored next to the count. Comparing the stored index to the current one is the whole reset logic.',
    'Use a deque for the sliding log and pop from the left while the oldest entry is at or older than the cutoff.',
    'A token bucket stores a float and a last touched time. Refill first, then decide, and never let tokens exceed the capacity.',
    'Write the trimming and refilling as a helper that both allow and remaining call. That is what keeps remaining honest.',
    'The gateway builds the key and counts the outcome. Every rule about time belongs to the limiter.',
  ],
  editorial: `
<p>Three algorithms, one interface. The interview is checking whether you can add a fourth without touching the gateway.</p>
<h3>Why the seam matters</h3>
<p>Fixed window is a counter and an index, which is why it is what people reach for first. Two of the tests exist to show its flaw: a client can spend a full limit at the end of one window and another full limit at the start of the next. The sliding log has no seam because it measures backwards from now, and it pays for that with memory proportional to the limit.</p>
<h3>The token bucket is the one that shapes traffic</h3>
<p>The other two are pass or fail against a count. A bucket has a level, so it absorbs a burst up to its capacity and then paces the caller at exactly the refill rate. That is why the partial token case is in the suite: 0.97 tokens is a rejection, not a rounding problem.</p>
<h3>Where the state lives</h3>
<p>Every limiter keys its own state. The gateway never holds a count, a window or a bucket, and it never asks a limiter what kind it is. That is the line that makes the judge's limiter drop in unchanged.</p>
<h3>Common traps</h3>
<ul>
  <li>Letting <code>remaining</code> consume a slot, which quietly halves every budget.</li>
  <li>Resetting a fixed window by comparing elapsed time to the window length. The window is absolute, not relative to the first request.</li>
  <li>Evicting sliding log entries with a strict comparison, which keeps an entry exactly one window old.</li>
  <li>Refilling a bucket without capping it, so an idle client accumulates an unlimited burst.</li>
  <li>Keying the gateway by client only, so a client's search traffic eats its upload budget.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
