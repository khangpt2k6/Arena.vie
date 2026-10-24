import type { Problem, TestCase } from '../types'
import referencePython from './rate-limiter.reference.py?raw'
import runnerPython from './rate-limiter.runner.py?raw'
import starterPython from './rate-limiter.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement three rate limiting algorithms behind one interface, and a
gateway that applies a limiter per route without knowing which algorithm it
holds.</p>

<p>The test harness also builds its own limiter and installs it into your
gateway with <code>add_rule</code>. It does not inherit from any class in the
starter. It has exactly these two methods:</p>

<pre><code>limiter.allow(key, timestamp)       # returns bool
limiter.remaining(key, timestamp)   # returns int</code></pre>

<p>Implement the following classes:</p>

<pre><code>class Limiter:
    def allow(self, key, timestamp) -&gt; bool
    def remaining(self, key, timestamp) -&gt; int


class FixedWindow(Limiter):
    def __init__(self, limit, window)
    def allow(self, key, timestamp) -&gt; bool
    def remaining(self, key, timestamp) -&gt; int


class SlidingWindowLog(Limiter):
    def __init__(self, limit, window)
    def allow(self, key, timestamp) -&gt; bool
    def remaining(self, key, timestamp) -&gt; int


class TokenBucket(Limiter):
    def __init__(self, capacity, refill_per_second)
    def allow(self, key, timestamp) -&gt; bool
    def remaining(self, key, timestamp) -&gt; int


class Gateway:
    def __init__(self)
    def add_rule(self, route, limiter) -&gt; None
    def request(self, timestamp, client, route) -&gt; str
    def stats(self) -&gt; str</code></pre>

<h3>The limiter interface</h3>
<p>Every limiter tracks each <code>key</code> separately. Two keys never share
a budget.</p>
<ul>
  <li><code>allow(key, timestamp)</code> returns <code>True</code> if a request for <code>key</code> is permitted at <code>timestamp</code>, otherwise <code>False</code>. <code>True</code> records the request. <code>False</code> records nothing.</li>
  <li><code>remaining(key, timestamp)</code> returns how many more requests for <code>key</code> would be allowed at <code>timestamp</code>. It is never negative. It records nothing, so calling it any number of times does not change later results.</li>
</ul>

<h3>FixedWindow(limit, window)</h3>
<p>Allow at most <code>limit</code> requests per key in each fixed window of
<code>window</code> seconds.</p>
<p>Requirements:</p>
<ul>
  <li>Windows start at time <code>0</code>. The window index of a timestamp is <code>int(timestamp // window)</code>.</li>
  <li>Each key has a count for its current window index. When a request arrives with a different window index, the count starts again from <code>0</code>.</li>
  <li><code>allow</code> returns <code>True</code> and adds 1 to the count if the count for the current window is less than <code>limit</code>. Otherwise it returns <code>False</code>.</li>
  <li><code>remaining</code> returns <code>limit</code> minus the count for the window holding <code>timestamp</code>, and at least <code>0</code>.</li>
  <li>With <code>limit=2</code> and <code>window=10</code>, requests at 9.0, 9.5, 10.0 and 10.1 are all allowed, because 9.x and 10.x are in different windows.</li>
</ul>

<h3>SlidingWindowLog(limit, window)</h3>
<p>Allow at most <code>limit</code> requests per key in any span of
<code>window</code> seconds.</p>
<p>Requirements:</p>
<ul>
  <li>Each key keeps a log of the timestamps at which a request was allowed.</li>
  <li>Before deciding, remove every entry with a timestamp less than or equal to <code>timestamp - window</code>. An entry exactly <code>window</code> seconds old is removed.</li>
  <li><code>allow</code> returns <code>True</code> and appends <code>timestamp</code> to the log if fewer than <code>limit</code> entries remain. Otherwise it returns <code>False</code>.</li>
  <li><code>remaining</code> returns <code>limit</code> minus the number of entries left after the removal, and at least <code>0</code>.</li>
  <li>With <code>limit=1</code> and <code>window=10</code>, after an allowed request at 5.0 a request at 14.9 is rejected and a request at 15.0 is allowed.</li>
</ul>

<h3>TokenBucket(capacity, refill_per_second)</h3>
<p>Give each key a bucket of tokens. A request costs one token.</p>
<p>Requirements:</p>
<ul>
  <li>A key's bucket starts full, with <code>capacity</code> tokens, at the first timestamp that key is seen by <code>allow</code> or <code>remaining</code>.</li>
  <li>Before deciding, add <code>(timestamp - last) * refill_per_second</code> tokens, where <code>last</code> is the previous timestamp seen for that key. The bucket never holds more than <code>capacity</code> tokens.</li>
  <li>The token count is a float. A bucket can hold part of a token.</li>
  <li><code>allow</code> returns <code>True</code> and removes one token if the bucket holds at least <code>1.0</code> tokens. Otherwise it returns <code>False</code>. A bucket holding <code>0.97</code> tokens rejects.</li>
  <li><code>remaining</code> returns the token count rounded down to an int.</li>
</ul>

<h3>Gateway.add_rule(route, limiter)</h3>
<p>Attach <code>limiter</code> to <code>route</code>.</p>
<p>Requirements:</p>
<ul>
  <li>A second rule for the same route replaces the first.</li>
  <li>The same limiter object can be attached to several routes.</li>
  <li><code>limiter</code> can be any object with <code>allow</code> and <code>remaining</code>, including the harness limiter.</li>
</ul>

<h3>Gateway.request(timestamp, client, route)</h3>
<p>Return <code>"allow"</code> or <code>"reject"</code>.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>route</code> has no rule, return <code>"allow"</code>.</li>
  <li>Otherwise call <code>limiter.allow(key, timestamp)</code> on the route's limiter, where <code>key</code> is <code>client + "|" + route</code>. Return <code>"allow"</code> if it returns <code>True</code>, otherwise <code>"reject"</code>.</li>
  <li>Because the key holds both parts, each client has its own budget on each route, even when one limiter is shared by several routes.</li>
  <li>The gateway uses only <code>allow</code> on a limiter. It does not check the limiter's class or read its fields.</li>
</ul>

<h3>Gateway.stats()</h3>
<p>Return <code>"allowed=&lt;a&gt; rejected=&lt;r&gt;"</code>, for example
<code>"allowed=4 rejected=1"</code>. The counts cover every request the gateway
has handled since it was created, including requests to routes with no
rule.</p>

<h3>Constraints</h3>
<ul>
  <li>Timestamps are float seconds, <code>0</code> or more. They can have a fractional part such as <code>1.5</code>. For one limiter they never go backwards.</li>
  <li><code>window</code> is a float greater than <code>0</code>.</li>
  <li><code>limit</code> and <code>capacity</code> are ints, <code>0</code> or more.</li>
  <li><code>refill_per_second</code> is a float, <code>0</code> or more.</li>
  <li>Keys, clients and routes are non-empty strings with no spaces.</li>
  <li>A test makes up to 40,000 calls on one limiter.</li>
</ul>

<h3>Important</h3>
<p>The tests verify:</p>
<ol>
  <li>The result of every <code>allow</code>, <code>remaining</code> and <code>request</code> call</li>
  <li>The <code>stats</code> string</li>
  <li>That the gateway works with the harness limiter</li>
</ol>
<p>The harness limiter inherits from nothing in the starter. A gateway that
checks for a concrete limiter class, or reads a limit, window or token field,
fails every case that installs it.</p>
<p>The large cases run up to 40,000 calls. A sliding log that never removes
old entries gets slower on every call.</p>

<h3>Example</h3>
<pre><code>f = FixedWindow(2, 60)
f.allow("alice", 0)             # True
f.remaining("alice", 0)         # 1

g = Gateway()
g.add_rule("read", f)
g.request(0, "alice", "read")   # "allow" (key "alice|read" has its own budget)
g.stats()                       # "allowed=1 rejected=0"</code></pre>
`

const source = `
<p>Stripe has asked for one. A Stripe Software Engineer Intern candidate in
Singapore (Glassdoor review RVW67999269, August 2022, offer accepted, on
<a href="https://www.glassdoor.com/Interview/Stripe-Software-Engineer-Intern-Interview-Questions-EI_IE671932.0,6_KO7,31_IP6.htm" target="_blank" rel="noreferrer">page 6 of the Glassdoor intern list</a>)
was asked to code a rate limiter for an API, and says the round cared more
about clean, readable code than about algorithms. The report is old and gives
no parts.</p>
<p>MongoDB asks it too. A full time candidate in Dublin wrote on
<a href="https://www.glassdoor.com/Interview/MongoDB-Interview-E433703-RVW104083636.htm" target="_blank" rel="noreferrer">Glassdoor</a>
that a March 2026 round with a staff engineer was designing and coding a
rate limiter, and that working code without help was expected.</p>
<p>Decagon: InterviewDB's
<a href="https://interviewdb.io/question/decagon" target="_blank" rel="noreferrer">Decagon list</a>
has one locked coding question titled Rate Limiter (phone screen and onsite,
September 2026). Nothing else about it is public.</p>
`

export const rateLimiter: Problem = {
  slug: 'rate-limiter',
  title: 'Rate Limiter',
  difficulty: 'Hard',
  companies: ['stripe', 'mongodb', 'decagon'],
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
  source,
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
