import type { Problem, TestCase } from '../types'
import referencePython from './hit-counter.reference.py?raw'
import runnerPython from './hit-counter.runner.py?raw'
import starterPython from './hit-counter.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement a counter that records hits and reports how many hits happened in the last <code>window</code> seconds.</p>

<p>Implement the following class:</p>

<pre><code>class HitCounter:
    def __init__(self, window=300)
    def hit(self, timestamp) -&gt; None
    def get_hits(self, timestamp) -&gt; int</code></pre>

<h3>Window</h3>
<ul>
  <li>At time <code>timestamp</code>, the window holds every hit at a time <code>t</code> with <code>timestamp - window &lt; t &lt;= timestamp</code>.</li>
  <li>A hit exactly <code>window</code> seconds old is outside the window. With <code>window=10</code>, a hit at time 5 is counted at time 14 and not counted at time 15.</li>
  <li>A hit at the same time as the query is inside the window.</li>
  <li>Several hits can share a timestamp. Each one counts as a separate hit.</li>
</ul>

<h3>HitCounter(window=300)</h3>
<p>Create a counter with no hits.</p>
<p>Requirements:</p>
<ul>
  <li><code>window</code> is the window length in seconds. It defaults to <code>300</code>.</li>
</ul>

<h3>HitCounter.hit(timestamp)</h3>
<p>Record one hit at time <code>timestamp</code>. Returns <code>None</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Each call records exactly one hit, even when an earlier hit has the same timestamp.</li>
</ul>

<h3>HitCounter.get_hits(timestamp)</h3>
<p>Return the number of hits in the window at time <code>timestamp</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Count every hit at a time <code>t</code> with <code>timestamp - window &lt; t &lt;= timestamp</code>.</li>
  <li>Return <code>0</code> when there are no such hits.</li>
  <li><code>get_hits</code> records nothing. Calling it twice at the same time returns the same number.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>window</code> is an integer, 1 or more.</li>
  <li>Timestamps are integers, 0 or more.</li>
  <li>Timestamps never decrease. Every call to <code>hit</code> or <code>get_hits</code> passes a timestamp greater than or equal to the timestamp of the call before it, whichever method that was.</li>
</ul>

<h3>Important</h3>
<p>The tests check the return value of every <code>get_hits</code> call.</p>
<p>The boundary is exclusive at the old end. A hit at <code>timestamp - window</code> is not counted. Keeping it counts every hit for one second too long.</p>

<h3>Example</h3>
<pre><code>counter = HitCounter()
counter.hit(1)
counter.hit(2)
counter.hit(3)
counter.get_hits(4)    # 3
counter.hit(300)
counter.get_hits(300)  # 4
counter.get_hits(301)  # 3 (the hit at 1 is now 300 seconds old)</code></pre>
`

export const hitCounter: Problem = {
  slug: 'hit-counter',
  title: 'Hit Counter',
  difficulty: 'Easy',
  budgetMinutes: 20,
  category: 'classic',
  group: 'modelling',
  topics: ['Queue', 'Sliding window', 'Data structures'],
  oopFocus: [
    'Pick the structure the access pattern asks for',
    'Keep a running total next to the data it summarises',
    'State a boundary rule exactly and test it',
  ],
  summary:
    'Count the hits in the last few minutes with a queue that drops old hits from the front.',
  description,
  levels: [],
  hints: [
    'Timestamps never decrease, so the oldest hit you hold is always the first one you recorded.',
    'A queue fits that: new hits go on the back, and hits that have left the window come off the front. collections.deque pops from the front in O(1).',
    'Write the drop rule once, in a private helper, and call it from get_hits. A hit at time t is gone when t <= timestamp - window.',
    'Hits that share a timestamp can share one queue entry holding a count. Keep a running total and get_hits never has to walk the queue.',
  ],
  editorial: `
<p>The whole problem rests on one constraint: timestamps never decrease. That means hits arrive in time order, so the oldest hit is always at the front of whatever you stored them in. A queue is the structure for that. New hits go on the back, and before answering <code>get_hits</code> you pop every hit that has left the window off the front.</p>

<pre><code>def _expire(self, now):
    cutoff = now - self._window
    while self._buckets and self._buckets[0][0] &lt;= cutoff:
        _, count = self._buckets.popleft()
        self._total -= count</code></pre>

<p>The reference stores <code>[timestamp, count]</code> pairs instead of one entry per hit, and keeps a running total. A burst of a thousand hits in one second is then one entry, memory is bounded by the window length, and <code>get_hits</code> is the drops plus one read. Each hit is pushed once and popped at most once, so both methods are O(1) amortized.</p>

<p>The trap is the boundary. The window is <code>timestamp - window &lt; t &lt;= timestamp</code>, so a hit exactly <code>window</code> seconds old is out. Writing <code>&lt;</code> instead of <code>&lt;=</code> in the drop loop keeps it one second too long, and only a test that queries exactly on the edge notices. The other trap is using a Python list and <code>pop(0)</code>, which is O(n) per pop.</p>

<p>A common follow-up: what if timestamps can arrive out of order? The front of the queue is no longer the oldest hit, and the answer becomes a fixed ring of <code>window</code> buckets indexed by <code>timestamp % window</code>, each remembering which second it last held.</p>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./hit-counter.tests.json').then((module) => module.default as TestCase[]),
}
