import type { Problem, TestCase } from '../types'
import referencePython from './rate-limiter.reference.py?raw'
import runnerPython from './rate-limiter.runner.py?raw'
import starterPython from './rate-limiter.starter.py?raw'

const description = `
<h3>The idea</h3>
<p>An API cannot let one client send unlimited requests, or one busy client
slows everyone else down. A <strong>rate limiter</strong> looks at each request
and decides: let it through, or turn it away. You build limiter algorithms
behind one shared interface, and a <strong>gateway</strong> that puts a limiter
on each route (a path such as <code>/search</code>) without caring which
algorithm it holds.</p>

<p>This problem has two parts, like the real interview. Part 1 is two limiters
and the gateway. Part 2 is the follow-up the interviewer asks next, and it opens
once Part 1 passes.</p>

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


class Gateway:
    def __init__(self)
    def add_rule(self, route, limiter) -&gt; None
    def request(self, timestamp, client, route) -&gt; str
    def stats(self) -&gt; str</code></pre>

<h3>The limiter interface</h3>
<p>Every limiter has the same two methods. A limiter keeps a separate budget
for each <code>key</code>. Two keys never share one.</p>
<ul>
  <li><code>allow(key, timestamp)</code> asks "may this request go now?". <code>True</code> lets it through and records it. <code>False</code> turns it away and records nothing.</li>
  <li><code>remaining(key, timestamp)</code> asks "how many more would be allowed right now?". It is never negative. It records nothing, so asking twice changes nothing.</li>
</ul>

<h3>The judge's own limiter</h3>
<p>Some tests build a limiter of their own and hand it to your gateway with
<code>add_rule</code>. It has only <code>allow</code> and
<code>remaining</code>, and it does not inherit from any class you wrote. So the
gateway must only call <code>allow</code>. It must never check which class a
limiter is, or read a limiter's fields.</p>

<h3>Rules for every part</h3>
<ul>
  <li>Timestamps are float seconds, 0 or more, and can have a fraction such as <code>1.5</code>. For one limiter they never go backwards.</li>
  <li>Keys, clients and routes are non-empty strings with no spaces.</li>
  <li>A test can make up to 40,000 calls on one limiter, so a limiter has to drop old data it no longer needs.</li>
  <li>The tests check the result of every <code>allow</code>, <code>remaining</code> and <code>request</code>, and every <code>stats</code> string.</li>
</ul>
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
    'Add a new algorithm without touching the code that uses it',
  ],
  summary:
    'Two window based rate limiters behind one interface and a gateway that never asks which one it holds, then a token bucket that plugs in for bursts.',
  source,
  description,
  levels: [
    {
      level: 1,
      minutes: 40,
      title: 'Two limiters and a gateway',
      goal: 'FixedWindow, SlidingWindowLog and Gateway',
      description: 'Build two window limiters behind one interface, and a gateway that uses them.',
      statement: `
<h3>Part 1: two limiters and a gateway</h3>
<p>Both limiters allow at most <code>limit</code> requests per key in
<code>window</code> seconds. They differ in what "in window seconds" means.</p>
<ul>
  <li><code>limit</code> is an int, 0 or more. A limit of 0 turns everything away.</li>
  <li><code>window</code> is a float above 0.</li>
</ul>

<h3>FixedWindow(limit, window)</h3>
<p>Time is cut into blocks of <code>window</code> seconds, starting at 0. Each
key gets <code>limit</code> requests per block.</p>
<ul>
  <li>The block a timestamp falls in is <code>int(timestamp // window)</code>.</li>
  <li>Keep a count per key for its current block. When a request lands in a different block, the count starts again from 0.</li>
  <li><code>allow</code>: if the count is below <code>limit</code>, add 1 and return <code>True</code>. Otherwise return <code>False</code>.</li>
  <li><code>remaining</code>: <code>limit</code> minus the count for the block holding <code>timestamp</code>, never below 0.</li>
  <li>With <code>limit=2</code> and <code>window=10</code>, requests at 9.0, 9.5, 10.0 and 10.1 are all allowed. 9.x and 10.x are in different blocks.</li>
</ul>

<h3>SlidingWindowLog(limit, window)</h3>
<p>Each key gets <code>limit</code> requests in the last <code>window</code>
seconds, counted back from now. There are no blocks.</p>
<ul>
  <li>Keep a log, per key, of the times its requests were allowed.</li>
  <li>Before answering, drop every logged time at or before <code>timestamp - window</code>. A request exactly <code>window</code> seconds old is gone.</li>
  <li><code>allow</code>: if fewer than <code>limit</code> times are left in the log, add <code>timestamp</code> and return <code>True</code>. Otherwise return <code>False</code>.</li>
  <li><code>remaining</code>: <code>limit</code> minus the times left after dropping, never below 0.</li>
  <li>With <code>limit=1</code> and <code>window=10</code>, after a request at 5.0 is allowed, one at 14.9 is turned away and one at 15.0 is allowed.</li>
</ul>

<h3>Gateway()</h3>
<p>Starts with no rules and both counts at 0.</p>
<ul>
  <li><code>add_rule(route, limiter)</code>: put <code>limiter</code> on <code>route</code>. A second rule for the same route replaces the first. One limiter object can sit on several routes.</li>
  <li><code>request(timestamp, client, route)</code>: return <code>"allow"</code> or <code>"reject"</code>. A route with no rule is always allowed. Otherwise call <code>allow(client + "|" + route, timestamp)</code> on the route's limiter.</li>
  <li>That key holds both names, so each client has its own budget on each route, even when two routes share one limiter.</li>
  <li><code>stats()</code>: return <code>"allowed=&lt;a&gt; rejected=&lt;r&gt;"</code>, for example <code>"allowed=4 rejected=1"</code>. It counts every request since the gateway was made, routes with no rule included.</li>
</ul>

<h3>Example</h3>
<pre><code>f = FixedWindow(2, 60)
f.allow("alice", 0)             # True
f.remaining("alice", 0)         # 1

g = Gateway()
g.add_rule("read", f)
g.request(0, "alice", "read")   # "allow", the key "alice|read" has its own budget
g.stats()                       # "allowed=1 rejected=0"</code></pre>
`,
    },
    {
      level: 2,
      minutes: 20,
      title: 'Allow bursts',
      goal: 'A limiter that lets short bursts through',
      description: 'The follow-up: one more limiter that plugs into the same interface.',
      statement: `
<h3>Part 2: allow bursts</h3>
<p>The interviewer's follow-up: "Some clients go quiet for a while and then
send a quick burst. We want to let a short burst through, as long as they stay
under a steady rate on average. Add a limiter for that, without changing the
gateway."</p>
<p>Add one more limiter. It plugs into the same interface:</p>

<pre><code>class TokenBucket(Limiter):
    def __init__(self, capacity, refill_per_second)
    def allow(self, key, timestamp) -&gt; bool
    def remaining(self, key, timestamp) -&gt; int</code></pre>

<h3>What changes</h3>
<p>Each key gets a bucket of tokens. A request costs one token. Tokens drip
back in as time passes, so a quiet client saves up for a burst.</p>
<ul>
  <li>A key's bucket starts full, with <code>capacity</code> tokens, the first time <code>allow</code> or <code>remaining</code> sees that key.</li>
  <li>Before answering, add <code>(timestamp - last) * refill_per_second</code> tokens, where <code>last</code> is the previous time this key was seen. Never go above <code>capacity</code>.</li>
  <li>The token count is a float, so a bucket can hold part of a token.</li>
  <li><code>allow</code>: if the bucket holds at least <code>1.0</code> token, take one and return <code>True</code>. Otherwise return <code>False</code>. A bucket with <code>0.97</code> tokens says no.</li>
  <li><code>remaining</code>: the token count rounded down to an int. It refills the same way, but takes nothing.</li>
  <li><code>capacity</code> is an int, 0 or more. <code>refill_per_second</code> is a float, 0 or more.</li>
  <li>The gateway does not change. A bucket on a route works like any other limiter.</li>
</ul>

<h3>Why this is harder</h3>
<p>Both Part 1 limiters count requests inside a window. A bucket has no window
and no count. Its state is a float and the last time it was touched, and it
changes just because time passed. So <code>remaining</code> has to refill
without spending, and a key nobody has seen yet starts full, not empty. This is
also the test of your Part 1 design: if the gateway checks which class a
limiter is, or the limiters share a counting base class, the bucket will not
fit without changes.</p>

<h3>Example</h3>
<pre><code>b = TokenBucket(2, 0.5)          # 2 tokens, half a token back per second
b.allow("alice", 0)              # True, 1 token left
b.allow("alice", 0)              # True, 0 left
b.allow("alice", 1)              # False, only 0.5 came back
b.remaining("alice", 2)          # 1, a whole token is back
b.allow("alice", 2)              # True

g = Gateway()
g.add_rule("upload", b)
g.request(10, "bob", "upload")   # "allow", bob's bucket starts full
g.stats()                        # "allowed=1 rejected=0"</code></pre>
`,
    },
  ],
  hints: [
    'Part 1: write the interface first, and make remaining part of it. Having to say how much is left keeps each algorithm honest.',
    'A fixed window needs the block number stored next to the count. Comparing the stored block to the current one is the whole reset rule.',
    'Use a deque for the sliding log, and pop from the left while the oldest time is at or before timestamp - window.',
    'Put the reset or the drop in one private helper that both allow and remaining call. Then remaining cannot drift from allow.',
    'The gateway builds the key and counts the outcome. Every rule about time belongs to the limiter.',
    'Part 2: a bucket stores two things per key, a float token count and the last time it was seen. Refill first, then decide, and cap at the capacity.',
    'Part 2: remaining refills too, it just never takes a token. Use the same refill helper in both methods.',
  ],
  editorial: `
<h3>Part 1: one interface, two ways to count</h3>
<p>Start with the questions worth asking out loud:</p>
<ul>
  <li><strong>What is the limit scoped to?</strong> A key, which the gateway builds from client plus route. Get this wrong and one client's search traffic eats its upload budget.</li>
  <li><strong>Does asking how much is left use anything up?</strong> No. <code>remaining</code> is a pure question, which is easy to say and easy to break.</li>
  <li><strong>Is a rejected request recorded?</strong> No. Only allowed requests use budget.</li>
  <li><strong>What about a route with no rule?</strong> Allowed, and still counted.</li>
</ul>

<table>
  <tr><th>Class</th><th>Owns</th><th>Answers</th></tr>
  <tr><td>Limiter (the contract)</td><td>nothing</td><td>allow and remaining, for a key at a time</td></tr>
  <tr><td>FixedWindow</td><td>a count and a block number per key</td><td>how many in the current block</td></tr>
  <tr><td>SlidingWindowLog</td><td>a deque of allowed times per key</td><td>how many in the last window seconds</td></tr>
  <tr><td>Gateway</td><td>a route to limiter map and two counters</td><td>which rule applies, and what happened</td></tr>
</table>

<pre><code>def _count(self, key, timestamp):
    block, count = self._counts.get(key, (None, 0))
    return count if block == self._block(timestamp) else 0

def _trim(self, key, timestamp):
    entries = self._log.setdefault(key, deque())
    cutoff = timestamp - self.window
    while entries and entries[0] &lt;= cutoff:
        entries.popleft()
    return entries</code></pre>
<ul>
  <li>Each limiter has one helper that both <code>allow</code> and <code>remaining</code> call. That is why <code>remaining</code> can never disagree with <code>allow</code>.</li>
  <li>The fixed window resets by comparing block numbers, not by measuring time since the first request. The blocks are fixed to the clock.</li>
  <li>The sliding log uses <code>&lt;=</code>, so a request exactly one window old is dropped.</li>
</ul>
<p>The fixed window has a known flaw, and two tests exist to show it. A client
can spend a full limit at the end of one block and another full limit at the
start of the next, so the real peak is twice the limit. The sliding log has no
seam because it measures back from now. It pays for that with memory: one
stored time per allowed request.</p>
<p>The gateway holds no count, no window and no log, and it never asks a limiter
what kind it is. That is why the judge's own limiter drops in unchanged.</p>

<h3>Part 2: a limiter with no window</h3>
<p>The follow-up checks whether a third algorithm can be added without touching
the gateway. If Part 1 was right, the whole change is one new class.</p>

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
    return int(self._refill(key, timestamp))       # refills, never takes</code></pre>
<ul>
  <li>Refill first, then decide. The other order leaves an idle client one step behind.</li>
  <li><code>min(self.capacity, ...)</code> is the cap. Without it, a client that is idle for an hour saves up an endless burst.</li>
  <li>The bucket is the only one of the three that shapes traffic. It lets a burst through up to its capacity, then paces the caller at exactly the refill rate. That is why 0.97 tokens is a no, not a rounding question.</li>
  <li>Cost per key: O(1) time and O(1) memory, against the log's memory that grows with the limit.</li>
</ul>
<p>The common traps across both parts: letting <code>remaining</code> use up a
slot, keeping a log entry exactly one window old, refilling a bucket without the
cap, and keying the gateway by client only, so one route starves another.</p>

<h3>What else they might ask</h3>
<ul>
  <li><strong>Many servers.</strong> Three servers each allowing the limit means three times the traffic. A shared store such as Redis with an atomic script fixes it, at a latency cost.</li>
  <li><strong>Memory.</strong> A key per client per route grows forever. Idle keys have to expire.</li>
  <li><strong>Sliding window counter.</strong> The common production middle ground: two fixed window counts, weighted by how far into the current block you are. O(1) memory and almost no seam.</li>
  <li><strong>Telling the caller when to retry.</strong> A "Retry-After" header comes straight out of <code>remaining</code> and the window or refill rate.</li>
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
