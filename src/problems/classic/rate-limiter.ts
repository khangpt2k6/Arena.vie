import type { Problem, TestCase } from '../types'
import referencePython from './rate-limiter.reference.py?raw'
import runnerPython from './rate-limiter.runner.py?raw'
import starterPython from './rate-limiter.starter.py?raw'

const description = `
<p>Design three rate limiting algorithms behind one interface, and a gateway that chooses between them without knowing how any of them works. Every limiter answers two questions about a key at a timestamp, and two keys never share a budget.</p>

<h3>The limiter interface</h3>
<pre><code>def allow(self, key: str, timestamp: float) -> bool
def remaining(self, key: str, timestamp: float) -> int</code></pre>
<ul>
  <li><code>allow(key, timestamp)</code> returns <code>True</code> when the request is permitted and <code>False</code> when it is not. A <code>True</code> also records the request. A <code>False</code> records nothing.</li>
  <li><code>remaining(key, timestamp)</code> returns how many requests would be allowed at that moment. It is never negative, and it consumes nothing.</li>
</ul>

<h3>The three limiters</h3>
<ul>
  <li><code>FixedWindow(limit, window)</code> cuts time into windows of fixed length starting at zero, so the window holding a timestamp is <code>int(timestamp // window)</code>. Each key gets <code>limit</code> requests per window, and the counter resets the moment the window index changes. It lets through up to twice the limit around a seam.</li>
  <li><code>SlidingWindowLog(limit, window)</code> keeps the timestamps at which a key was allowed. Before deciding, drop every entry at or older than <code>timestamp - window</code>, then allow while fewer than <code>limit</code> entries survive. An entry exactly one window old has aged out.</li>
  <li><code>TokenBucket(capacity, refill_per_second)</code> gives each key a bucket that starts full at the first timestamp that key is seen. Before deciding, add <code>elapsed * refill_per_second</code> tokens, capped at the capacity. A request costs one whole token, so a bucket holding <code>0.97</code> tokens allows nothing.</li>
</ul>

<h3>The gateway</h3>
<pre><code>Gateway()
def add_rule(self, route: str, limiter) -> None
def request(self, timestamp: float, client: str, route: str) -> str
def stats(self) -> str</code></pre>
<ul>
  <li><code>add_rule(route, limiter)</code> attaches a limiter to a route. A second rule for the same route replaces the first.</li>
  <li><code>request(timestamp, client, route)</code> returns <code>'allow'</code> or <code>'reject'</code>. The limiter key is the client and the route joined by <code>|</code>, so one rule still gives every client its own budget. A route with no rule is always allowed.</li>
  <li><code>stats()</code> returns <code>'allowed=4 rejected=1'</code>, counting every request the gateway has seen since it was created, including requests to routes with no rule.</li>
</ul>

<h3>Extensibility requirement</h3>
<p>The judge installs its own limiter into the gateway. It inherits from nothing in the starter and implements only <code>allow</code> and <code>remaining</code>. A gateway that names a concrete limiter, or reaches for a limit or a window, fails those cases.</p>

<h3>Output format</h3>
<pre><code>request -> 'allow' or 'reject'
stats   -> f'allowed={n} rejected={n}'</code></pre>

<h3>Constraints</h3>
<ul>
  <li>Timestamps and window lengths are <code>float</code> seconds. They may have a fractional part such as <code>1.5</code>, and they never go backwards.</li>
  <li><code>limit</code>, <code>capacity</code> and every value <code>remaining</code> returns are <code>int</code>. A token count held internally is a <code>float</code>, and only <code>remaining</code> rounds it down.</li>
</ul>
`

export const rateLimiter: Problem = {
  slug: 'rate-limiter',
  title: 'Rate Limiter',
  difficulty: 'Hard',
  budgetMinutes: 60,
  category: 'classic',
  group: 'pluggable',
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
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What is the limit scoped to?</strong> A key, and the gateway builds it from client plus route. Get this wrong and one client's search traffic eats its upload budget.</li>
  <li><strong>Does asking how much is left consume anything?</strong> No. remaining is a pure query, which is easy to say and easy to violate.</li>
  <li><strong>Are timestamps monotonic?</strong> Yes, they never go backwards. Ask, because a token bucket with clock skew needs a guard.</li>
  <li><strong>Is a rejected request recorded?</strong> No. Only allowed requests consume budget, in all three algorithms.</li>
  <li><strong>What happens to a route with no rule?</strong> It is allowed and still counted. Silence there is a real product decision.</li>
  <li><strong>Do we need distributed correctness?</strong> Not here, single process. Say it, because it is the first follow-up.</li>
</ul>

<h3>What kind of problem is this</h3>
<ul>
  <li>Three interchangeable algorithms behind one interface, chosen at configuration time. That is <strong>Strategy</strong> wearing a systems hat.</li>
  <li>The interview is checking whether a fourth algorithm can be added without touching the gateway, so the real subject is the boundary, not the arithmetic.</li>
  <li>Each algorithm is also a small piece of state design: what does this limiter have to remember per key, and how does it forget.</li>
</ul>

<h3>Entities and who owns what</h3>
<table>
  <tr><th>Class</th><th>Owns</th><th>Answers</th></tr>
  <tr><td>Limiter (contract)</td><td>nothing</td><td>allow and remaining, for a key at a timestamp</td></tr>
  <tr><td>FixedWindow</td><td>a count and a window index per key</td><td>how many in the current window</td></tr>
  <tr><td>SlidingWindowLog</td><td>a deque of allowed timestamps per key</td><td>how many in the last window seconds</td></tr>
  <tr><td>TokenBucket</td><td>a float level and a last touched time per key</td><td>is there a whole token available</td></tr>
  <tr><td>Gateway</td><td>a route to limiter map and two counters</td><td>which rule applies, and what happened</td></tr>
</table>
<p>The gateway holds no count, no window and no bucket, and it never asks a limiter what kind it is. That line is why the judge's limiter drops in unchanged.</p>

<h3>The thinking process, in order</h3>
<ol>
  <li>Write the interface first, and make remaining part of it. Being forced to answer how much is left is what keeps each algorithm honest.</li>
  <li>For each algorithm, write down the per key state in one sentence before writing code.</li>
  <li>Extract the shared step. Fixed window recomputes an index, sliding log trims, token bucket refills. Each is a helper called by both allow and remaining.</li>
  <li>Decide the boundary conditions explicitly. Is an entry exactly one window old in or out, and is a bucket at 0.97 tokens allowed.</li>
  <li>Write the gateway last, and notice it only builds a key and counts an outcome.</li>
</ol>

<h3>The code that carries the idea</h3>
<pre><code>def _refill(self, key, timestamp):
    tokens, last = self._state.get(key, (self.capacity, timestamp))   # starts full
    tokens = min(self.capacity, tokens + max(0.0, timestamp - last) * self.rate)
    self._state[key] = (tokens, timestamp)
    return tokens

def allow(self, key, timestamp):
    tokens = self._refill(key, timestamp)
    if tokens &lt; 1.0:
        return False
    self._state[key] = (tokens - 1.0, timestamp)
    return True

def remaining(self, key, timestamp):
    return int(self._refill(key, timestamp))       # refills, never consumes</code></pre>
<ul>
  <li>Refill first, then decide. Reversing those two makes an idle client permanently one tick behind.</li>
  <li><code>min(self.capacity, ...)</code> is the cap. Without it an idle client accumulates an unbounded burst, which is the difference between shaping traffic and doing nothing.</li>
  <li>The same helper serves both entry points, which is exactly why remaining cannot drift from allow.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li>FixedWindow: O(1) time and O(1) memory per key. Cheapest of the three, and the only one with a seam.</li>
  <li>SlidingWindowLog: amortised O(1) per call, but O(limit) memory per key, since it stores one timestamp per allowed request.</li>
  <li>TokenBucket: O(1) time and O(1) memory per key, and it is the only one that paces rather than gates.</li>
  <li>Across all three, memory grows with the number of distinct keys, not with traffic. Nothing here evicts idle keys, which is the first thing to fix in production.</li>
</ul>

<h3>Why the seam matters</h3>
<ul>
  <li>Fixed window is a counter and an index, which is why people reach for it first.</li>
  <li>Two of the tests exist to show its flaw: a client can spend a full limit at the end of one window and another full limit at the start of the next, so the real peak is twice the configured limit.</li>
  <li>The sliding log has no seam because it measures backwards from now. It pays for that with memory proportional to the limit.</li>
  <li>The bucket is the one that shapes traffic. It absorbs a burst up to its capacity and then paces the caller at exactly the refill rate, which is why 0.97 tokens is a rejection and not a rounding problem.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Letting remaining consume a slot, which quietly halves every budget.</li>
  <li>Resetting a fixed window by comparing elapsed time to the window length. The window is absolute, not relative to the first request.</li>
  <li>Evicting sliding log entries with a strict comparison, which keeps an entry exactly one window old.</li>
  <li>Refilling a bucket without capping it.</li>
  <li>Keying the gateway by client only, so one route starves another.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Distributed.</strong> Three processes each allowing the limit means three times the traffic. Redis with an atomic script, or a central token service, and both have a latency cost.</li>
  <li><strong>Memory.</strong> A key per client per route grows without bound. Expiring idle keys is required, and it interacts with correctness for the sliding log.</li>
  <li><strong>Sliding window counter.</strong> The production compromise: two fixed window counters weighted by position, O(1) memory and no full seam.</li>
  <li><strong>Feedback to the caller.</strong> Retry after headers come straight out of remaining and the refill rate, which is a good argument for having remaining in the interface at all.</li>
  <li><strong>Fairness.</strong> A global limit plus a per client limit is two limiters composed, which the interface already allows.</li>
</ul>
`,
  classMap: {
    nodes: [
      {
        name: 'Gateway',
        owns: [
          'route to limiter rules',
          'allowed and blocked counts'
        ],
        answers: [
          'which rule covers this route',
          'was this request let through'
        ]
      },
      {
        name: 'Limiter',
        owns: [
          'nothing, it is two methods'
        ],
        answers: [
          'may this key go now',
          'how many has it got left'
        ]
      },
      {
        name: 'FixedWindow',
        owns: [
          'a count per key per window'
        ],
        answers: [
          'is this window full yet'
        ]
      },
      {
        name: 'SlidingWindowLog',
        owns: [
          'a timestamp log per key'
        ],
        answers: [
          'how many landed in the last window'
        ]
      },
      {
        name: 'TokenBucket',
        owns: [
          'tokens and a last refill time per key'
        ],
        answers: [
          'is there a token to spend'
        ]
      }
    ],
    edges: [
      {
        from: 'Gateway',
        to: 'Limiter',
        label: 'one per route'
      },
      {
        from: 'Limiter',
        to: 'FixedWindow',
        label: 'implemented by'
      },
      {
        from: 'Limiter',
        to: 'SlidingWindowLog',
        label: 'implemented by'
      },
      {
        from: 'Limiter',
        to: 'TokenBucket',
        label: 'implemented by'
      }
    ],
    flows: {
      request: [
        'Gateway',
        'Limiter',
        'TokenBucket'
      ],
      add_rule: [
        'Gateway',
        'Limiter'
      ],
      stats: [
        'Gateway'
      ]
    }
  },
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./rate-limiter.tests.json').then((module) => module.default as TestCase[]),
}
