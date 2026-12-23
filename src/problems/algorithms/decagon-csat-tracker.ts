import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './decagon-csat-tracker.leetcode.json'
import referenceJavaScript from './decagon-csat-tracker.reference.js?raw'
import referencePython from './decagon-csat-tracker.reference.py?raw'
import starterJavaScript from './decagon-csat-tracker.starter.js?raw'
import starterPython from './decagon-csat-tracker.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given a stream of closed support conversations. Each one has a
customer satisfaction (CSAT) score from 1 to 5. Implement the
<code>CSATTracker</code> class, which keeps the scores of the last
<code>windowSize</code> time units and answers queries about them. Each
level adds to the same class.</p>

<p>Each test case is two lines: the operations, then their arguments. The
judge builds the object with the first operation and calls the rest in
order. The expected answer is the list of return values, with
<code>null</code> for the constructor and for methods that return
nothing.</p>
`

const source = `
<p>This is the Decagon phone screen question reported most often. A Software
Engineer candidate interviewed in April 2026 wrote it up on
<a href="https://prachub.com/interview-experiences/decagon-software-engineer-interview-experience-csat-tracker-question-on-the-phone-screen" target="_blank" rel="noreferrer">PracHub</a>:
one question in 45 minutes, which they called the usual phone screen
question: a class that tracks CSAT scores. In short, scores run from 1 to 5,
each record has a conversation id and a rising timestamp, and the class
returns the average over a time window. The first follow-up added updates
that do nothing once a conversation has left the window. The second added a
percentile such as the median. PracHub's
<a href="https://prachub.com/coding-questions/implement-a-csat-sliding-window-tracker" target="_blank" rel="noreferrer">write-up of the question</a>
adds the window rule (active while <code>current_time - timestamp &lt;= window_size</code>)
and the nearest rank percentile used here.</p>
<p>The <a href="https://www.1point3acres.com/interview/company/decagon" target="_blank" rel="noreferrer">1point3acres Decagon list</a>
has the same class in several full time SWE threads: a Python CSATTracker
with averages, updates and expired records
(<a href="https://www.1point3acres.com/interview/thread/1193068" target="_blank" rel="noreferrer">October 2026</a>),
a 45 minute phone screen with updates and percentiles
(<a href="https://www.1point3acres.com/interview/thread/1176118" target="_blank" rel="noreferrer">May 2026</a>),
methods to insert scores, average them and correct them, with a focus on timestamps
(<a href="https://www.1point3acres.com/interview/thread/1168182" target="_blank" rel="noreferrer">March 2026</a>),
and a CSAT tracker in an onsite
(<a href="https://www.1point3acres.com/interview/thread/1168471" target="_blank" rel="noreferrer">March 2026</a>).
Those threads need a login, so only their summaries were read. InterviewDB
lists a locked question titled "Mado Average" (12 reports, phone screen and
onsite, last in September 2026), which is likely the same one. None of these
reports is from an intern loop.</p>
<p>Two choices here are not from the reports. The report rounds the average
with Python's <code>round(x, 2)</code>; this version returns it unrounded,
because Python rounds halves to even and JavaScript's
<code>Math.round</code> does not, so the two languages would disagree on an
average like 2.125. An empty percentile returns <code>-1</code> instead of
<code>None</code>. Ask in the real round which they want.</p>
<p>Amazon asked the first level in a US intern final. A Seattle SDE intern
candidate, interviewed in May 2024, wrote on
<a href="https://www.glassdoor.com/Interview/Amazon-Interview-E6036-RVW89764810.htm" target="_blank" rel="noreferrer">Glassdoor</a>
that the technical question was running averages over a window of fixed
size, with time and space complexity follow-ups.</p>
`

export const decagonCsatTracker: Problem = {
  slug: 'decagon-csat-tracker',
  title: 'CSAT Sliding Window Tracker',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['decagon', 'amazon'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Design', 'Sliding window', 'Queue', 'Hash map'],
  oopFocus: [
    'Expire from the front of a queue, since the oldest conversation always leaves first',
    'Keep a running sum so the average never rescans the window',
    'Use the five possible scores as buckets instead of sorting for a percentile',
  ],
  summary:
    'Record conversation scores with timestamps and answer the average over a sliding window, then update scores still in the window, then answer a nearest rank percentile.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Windowed average',
      goal: 'A queue and a running sum, O(1) amortized per call',
      description: 'Record scores and return the average of the active ones.',
      statement: `
<p>Implement the following methods in the <code>CSATTracker</code>
class:</p>
<ul>
  <li><code>CSATTracker(int windowSize)</code>: starts an empty tracker.</li>
  <li><code>void record(String conversationId, int score, int timestamp)</code>: records a closed conversation and its score.</li>
  <li><code>double getAverage(int currentTime)</code>: returns the average score of the conversations active at <code>currentTime</code>, or <code>0</code> if none is active.</li>
</ul>
<p>Rules:</p>
<ul>
  <li>A conversation recorded at <code>timestamp</code> is <strong>active</strong> at time <code>t</code> while <code>t - timestamp &lt;= windowSize</code>. Both ends count: with a window of 10, a conversation recorded at 0 is still active at 10 and expired at 11.</li>
  <li>Time only moves forward. <code>record</code> timestamps are strictly increasing, and every call that takes a time (<code>record</code> and <code>getAverage</code>) gets a time at least as large as the previous one.</li>
  <li>Return the average without rounding. The judge compares it to 5 decimal places.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= windowSize &lt;= 10<sup>9</sup></code></li>
  <li><code>1 &lt;= score &lt;= 5</code></li>
  <li><code>0 &lt;= timestamp, currentTime &lt;= 2 * 10<sup>9</sup></code></li>
  <li>Each <code>conversationId</code> is recorded at most once.</li>
  <li>At most <code>6 * 10<sup>4</sup></code> calls per case.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case keeps 1,000 conversations active
and asks for the average after each of 1,000 records, with a 300 ms limit.
An O(n) <code>getAverage</code> is too slow. Can <code>getAverage</code> run
in O(1), not counting the work to remove expired conversations?</p>
`,
    },
    {
      level: 2,
      minutes: 5,
      title: 'Update',
      goal: 'Correct a score in place, keep the sum right',
      description: 'Change the score of a conversation that is still in the window.',
      statement: `
<p>Add one method. All level 1 methods and rules still apply.</p>
<ul>
  <li><code>void update(String conversationId, int score)</code>: sets the score of <code>conversationId</code> to <code>score</code>.</li>
</ul>
<p>Rules:</p>
<ul>
  <li><code>update</code> takes no time. It applies only if the conversation is still active at the <em>latest</em> time the tracker has seen, from any earlier <code>record</code> or <code>getAverage</code> call.</li>
  <li>If the conversation has expired, or was never recorded, nothing changes.</li>
  <li>An update keeps the original timestamp. The conversation expires at the same time it would have without the update.</li>
  <li>A later update to the same conversation replaces the earlier one.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 constraints hold.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case makes 500 updates against a
window of 1,000 conversations, with an average after each and a 300 ms
limit. Can <code>update</code> run in O(1)?</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'Percentile',
      goal: 'Only five scores exist, so count them',
      description: 'Return the score at a given percentile of the active window.',
      statement: `
<p>Add one method. All earlier methods and rules still apply.</p>
<ul>
  <li><code>int getPercentile(int currentTime, int p)</code>: returns the score at percentile <code>p</code> of the conversations active at <code>currentTime</code>, or <code>-1</code> if none is active. Like <code>getAverage</code>, it moves the clock to <code>currentTime</code>.</li>
</ul>
<p>Use the nearest rank definition. Sort the <code>n</code> active scores
in ascending order and take the one at rank <code>r = ceil(p * n / 100)</code>,
counting ranks from 1. For example, p50 of <code>[3, 5]</code> is rank 1,
the score 3. p100 is always the highest score.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 and level 2 constraints hold.</li>
  <li><code>1 &lt;= p &lt;= 100</code></li>
</ul>
<p><strong>Follow-up:</strong> can <code>getPercentile</code> run faster
than O(n log n) per call?</p>
`,
    },
  ],
  hints: [
    'Level 1: timestamps only grow, so the oldest active conversation is always the next one to expire. A queue in arrival order lets you drop expired ones from the front.',
    'Keep the sum and the count of the active scores. Add on record, subtract on expiry, and the average is one division.',
    'Expire at the start of every call that takes a time, including record. Because time never goes back, what is expired stays expired.',
    'Level 2: keep a map from conversation id to its current score, holding only active conversations. An update to an id that is not in the map is the no-op case.',
    'On an update, change the running sum by new score minus old score. The queue does not move: the timestamp did not change.',
    'Level 3: there are only five possible scores. Keep a count per score, walk the counts from 1 upward, and stop when the running total reaches the rank.',
    'Compute the rank with integers: (p * n + 99) // 100. In floating point, 7 / 100 * 100 is 7.000000000000001, and its ceiling is 8.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Is the window edge inclusive?</strong> Here yes: <code>t - timestamp &lt;= windowSize</code>. Ask; an off by one at the edge is the most common bug in this question.</li>
  <li><strong>Can time go backwards?</strong> No. Record timestamps strictly increase and query times never drop. That is what makes a queue enough.</li>
  <li><strong>What does an empty window return?</strong> 0 for the average, -1 for a percentile here.</li>
  <li><strong>Which time decides whether an update applies?</strong> The latest one seen, since <code>update</code> carries none.</li>
  <li><strong>Rounding?</strong> The report rounds to two places. Ask whether they want <code>round(x, 2)</code> or a formatted string, and be ready to say that Python rounds a half to even.</li>
</ul>

<h3>Level 1: a queue and a running sum</h3>
<pre><code>def _advance(self, now):
    while self.queue and now - self.queue[0][0] &gt; self.window:
        _, cid = self.queue.popleft()
        score = self.score.pop(cid)
        self.sum -= score

def record(self, cid, score, timestamp):
    self._advance(timestamp)
    self.queue.append((timestamp, cid))
    self.score[cid] = score
    self.sum += score

def getAverage(self, now):
    self._advance(now)
    return self.sum / len(self.score) if self.score else 0.0</code></pre>
<p>Each conversation enters the queue once and leaves once, so all the
expiring together costs O(n) over the whole run, O(1) amortized per call.
The average is one division. In JavaScript, <code>Array.shift()</code> is
O(n); keep a head index instead and let the array grow.</p>

<h3>Level 2: update through a map</h3>
<pre><code>def update(self, cid, score):
    old = self.score.get(cid)
    if old is None:          # expired or never recorded
        return
    self.score[cid] = score
    self.sum += score - old</code></pre>
<p>The map only ever holds active conversations, because expiry removes
them from it. So "is it still active?" is a lookup, and the queue does not
need to change: the timestamp is the same. Store the score in the map, not
in the queue, or the update has to find the queue entry first.</p>

<h3>Level 3: five buckets</h3>
<pre><code>def getPercentile(self, now, p):
    self._advance(now)
    n = len(self.score)
    if n == 0:
        return -1
    rank = (p * n + 99) // 100
    seen = 0
    for s in range(1, 6):
        seen += self.counts[s]
        if seen &gt;= rank:
            return s</code></pre>
<p>Keep <code>counts[s]</code>, the number of active conversations scored
<code>s</code>, and adjust it on record, expiry and update. A percentile is
then a walk over five numbers. If scores were arbitrary, you would reach for
two heaps (for the median only) or an order statistic tree or a Fenwick tree
over the score range, and you should say so when the interviewer asks.</p>

<h3>Complexity</h3>
<ul>
  <li><code>record</code>, <code>getAverage</code>, <code>getPercentile</code>: O(1) amortized, plus O(5) for the percentile walk.</li>
  <li><code>update</code>: O(1).</li>
  <li>Space: O(w), the conversations in the window.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li><code>&lt;</code> instead of <code>&lt;=</code> at the window edge, or expiring on <code>&gt;=</code>.</li>
  <li>Expiring only in <code>getAverage</code>. Then <code>update</code> sees a conversation that a later <code>record</code> should already have expired.</li>
  <li>Letting an update reset the timestamp, which keeps a corrected conversation alive too long.</li>
  <li>Forgetting the old score when updating, so the sum drifts.</li>
  <li><code>ceil(p / 100 * n)</code> in floating point. For p = 7 and n = 100 it gives rank 8.</li>
  <li>Integer division in the average. <code>(4 + 1) / 2</code> is 2.5, not 2.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Timestamps arrive out of order.</strong> The queue breaks. Bucket by time (one bucket per second for a fixed window, a ring buffer), or keep a sorted structure keyed by timestamp.</li>
  <li><strong>Average per agent or per customer.</strong> One tracker per key in a map, or one queue with per-key sums.</li>
  <li><strong>Many threads record at once.</strong> A lock around the tracker, or per-shard trackers merged at query time, since sum, count and counts all add up.</li>
  <li><strong>Memory with a window of a month.</strong> Pre-aggregate by minute: a queue of (minute, sum, count, counts) instead of one entry per conversation, at the cost of minute-level expiry and no per-conversation update.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./decagon-csat-tracker.tests.json').then((module) => module.default as TestCase[]),
}
