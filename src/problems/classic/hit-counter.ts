import type { Problem, TestCase } from '../types'
import referencePython from './hit-counter.reference.py?raw'
import runnerPython from './hit-counter.runner.py?raw'
import starterPython from './hit-counter.starter.py?raw'

const description = `
<h3>The idea</h3>
<p>A website wants to know how busy it is right now. Every page visit is one
<strong>hit</strong>. You build a counter that records hits and answers one
question: how many hits came in during the last <code>window</code> seconds?</p>

<p>This problem has two parts, like the real interview. Part 1 is the basic
counter. Part 2 is the follow-up the interviewer asks next, and it opens once
Part 1 passes.</p>

<pre><code>class HitCounter:
    def __init__(self, window=300)
    def hit(self, timestamp) -&gt; None
    def get_hits(self, timestamp) -&gt; int</code></pre>

<h3>What "the last window seconds" means</h3>
<p>When you ask at time <code>timestamp</code>, count every hit at a time
<code>t</code> where <code>timestamp - window &lt; t &lt;= timestamp</code>.</p>
<ul>
  <li>A hit at the same second as the question counts.</li>
  <li>A hit exactly <code>window</code> seconds old does <strong>not</strong>
  count. With <code>window=10</code>, a hit at time 5 is counted at time 14
  but not at time 15.</li>
  <li>Many hits can share one timestamp. Each one counts.</li>
</ul>

<h3>Rules for every part</h3>
<ul>
  <li><code>window</code> is an integer, 1 or more. It defaults to <code>300</code>.</li>
  <li>Timestamps are integers, 0 or more.</li>
  <li>The tests check the number every <code>get_hits</code> call returns.</li>
</ul>
`

export const hitCounter: Problem = {
  slug: 'hit-counter',
  title: 'Hit Counter',
  difficulty: 'Easy',
  budgetMinutes: 25,
  category: 'classic',
  group: 'modelling',
  topics: ['Queue', 'Sliding window', 'Heap'],
  oopFocus: [
    'Pick the structure the access pattern asks for',
    'Keep a running total next to the data it summarises',
    'Notice which assumption a follow-up breaks',
  ],
  summary:
    'Count the hits in the last few minutes, then keep the count right when some hits arrive late.',
  description,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Count recent hits',
      goal: 'hit and get_hits',
      description: 'Record hits and count the ones inside the window.',
      statement: `
<h3>Part 1: count recent hits</h3>
<p>Build the counter. Time only moves forward in this part.</p>

<h3>HitCounter(window=300)</h3>
<p>Start a counter with no hits. <code>window</code> is how many seconds back
<code>get_hits</code> looks.</p>

<h3>hit(timestamp)</h3>
<p>Record one hit at time <code>timestamp</code>. Return nothing.</p>
<ul>
  <li>Every call is one more hit, even if an earlier hit had the same timestamp.</li>
</ul>

<h3>get_hits(timestamp)</h3>
<p>Return how many hits are inside the window at time <code>timestamp</code>.</p>
<ul>
  <li>Return <code>0</code> when there are none.</li>
  <li>Asking does not change anything. Asking twice at the same time gives the same answer.</li>
</ul>

<h3>Part 1 rule</h3>
<ul>
  <li>Time never goes backwards. Every call, to <code>hit</code> or to
  <code>get_hits</code>, has a timestamp equal to or bigger than the call
  before it.</li>
</ul>

<h3>Example</h3>
<pre><code>counter = HitCounter()
counter.hit(1)
counter.hit(2)
counter.hit(3)
counter.get_hits(4)    # 3
counter.hit(300)
counter.get_hits(300)  # 4
counter.get_hits(301)  # 3, the hit at 1 is now 300 seconds old</code></pre>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'Late hits',
      goal: 'Hits can arrive out of order',
      description: 'The follow-up: the same counter, with one rule taken away.',
      statement: `
<h3>Part 2: late hits</h3>
<p>The interviewer's follow-up: "Hits come from many servers, and some of them
reach you a few seconds late. Does your counter still work?"</p>
<p>The methods stay the same. One Part 1 rule goes away.</p>

<h3>What changes</h3>
<ul>
  <li><code>hit(timestamp)</code> can now be called with a timestamp
  <strong>smaller</strong> than an earlier call. That is a late hit, and it
  still counts.</li>
  <li>A late hit is never more than <code>window - 1</code> seconds older than
  the newest timestamp seen so far, by either method. So a late hit is always
  inside the current window when it arrives.</li>
  <li><code>get_hits(timestamp)</code> never goes backwards. Its timestamp is
  always equal to or bigger than every timestamp seen before it.</li>
</ul>

<h3>Why this is harder</h3>
<p>If your Part 1 counter keeps hits in arrival order and drops old ones from
the front, the front is no longer the oldest hit. A late hit can sit behind a
newer one and never get dropped, or get dropped too early.</p>

<h3>Example</h3>
<pre><code>counter = HitCounter(10)
counter.hit(8)
counter.hit(3)         # late, 5 seconds behind
counter.get_hits(9)    # 2
counter.get_hits(13)   # 1, the hit at 3 left the window
counter.get_hits(18)   # 0</code></pre>
`,
    },
  ],
  hints: [
    'Part 1: time only moves forward, so the oldest hit you hold is always the first one you recorded. A queue fits that, and collections.deque pops from the front in O(1).',
    'Write the drop rule once, in a private helper, and call it from get_hits. A hit at time t is gone when t <= timestamp - window.',
    'Hits that share a timestamp can share one entry holding a count. Keep a running total and get_hits never has to walk all the hits.',
    'Part 2: arrival order is no longer time order. You still need the oldest second quickly. A min heap of seconds gives you that, or a ring of window buckets indexed by timestamp % window.',
  ],
  editorial: `
<h3>Part 1: a queue is enough</h3>
<p>Time only moves forward, so hits arrive in time order and the oldest hit is
always at the front of whatever you stored them in. New hits go on the back.
Before answering <code>get_hits</code>, pop every hit that has left the window
off the front.</p>

<pre><code>def _expire(self, now):
    cutoff = now - self._window
    while self._buckets and self._buckets[0][0] &lt;= cutoff:
        _, count = self._buckets.popleft()
        self._total -= count</code></pre>

<p>Store <code>[timestamp, count]</code> pairs instead of one entry per hit,
and keep a running total. A burst of a thousand hits in one second is then one
entry, and <code>get_hits</code> is the drops plus one read. Each second is
pushed once and popped at most once, so both methods are O(1) amortized.</p>

<p>The trap is the boundary. The window is
<code>timestamp - window &lt; t &lt;= timestamp</code>, so a hit exactly
<code>window</code> seconds old is out. Writing <code>&lt;</code> instead of
<code>&lt;=</code> in the drop loop keeps it one second too long. The other trap
is a Python list with <code>pop(0)</code>, which is O(n) per pop.</p>

<h3>Part 2: the front is not the oldest any more</h3>
<p>A late hit breaks the one thing the queue relied on. Append a hit at 3 after
a hit at 8 and the queue front is 8, so the drop loop stops there and the hit at
3 is never removed. You need "give me the oldest second" without relying on
arrival order.</p>

<pre><code>def hit(self, timestamp):
    if timestamp not in self._counts:
        self._counts[timestamp] = 0
        heapq.heappush(self._seconds, timestamp)
    self._counts[timestamp] += 1
    self._total += 1

def _expire(self, now):
    cutoff = now - self._window
    while self._seconds and self._seconds[0] &lt;= cutoff:
        second = heapq.heappop(self._seconds)
        self._total -= self._counts.pop(second)</code></pre>

<ul>
  <li>A dict from second to count still merges a burst into one entry.</li>
  <li>A min heap of seconds always gives the oldest one, whatever order they came in. That costs O(log n) per new second instead of O(1).</li>
  <li>The expire loop is the same idea as Part 1. Only the structure under it changed, which is the point of the follow-up.</li>
</ul>

<p>The other well known answer is a ring of <code>window</code> buckets, where
bucket <code>t % window</code> holds the count for second <code>t</code> and
remembers which second it holds. It is O(1) per call and fixed memory, but the
memory is the window length, which is a poor fit for a very large window.</p>

<h3>What else they might ask</h3>
<ul>
  <li><strong>Huge traffic.</strong> Millions of hits per second. Counting per second, as both parts do, already keeps memory tied to the window, not to the traffic.</li>
  <li><strong>Many threads.</strong> Two hits at once both bump the total. Say where the lock goes, or use one counter per thread and add them up when asked.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./hit-counter.tests.json').then((module) => module.default as TestCase[]),
}
