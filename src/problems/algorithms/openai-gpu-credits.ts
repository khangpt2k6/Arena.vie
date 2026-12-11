import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './openai-gpu-credits.leetcode.json'
import referenceJavaScript from './openai-gpu-credits.reference.js?raw'
import referencePython from './openai-gpu-credits.reference.py?raw'
import starterJavaScript from './openai-gpu-credits.starter.js?raw'
import starterPython from './openai-gpu-credits.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A team buys GPU time with credits. Each credit has an amount and a window
of time in which it can be spent, and whatever is left when the window closes
is lost. Build the ledger that records credits and charges and reports the
balance at a given time.</p>
<p>All times are whole seconds. A credit added at <code>timestamp</code> with
<code>expiration</code> is usable from <code>timestamp</code> up to, but not
including, <code>timestamp + expiration</code>.</p>
`

const source = `
<p>This is the most repeated OpenAI coding question on PracHub: nine entries
between July 2025 and March 2026, eight for Software Engineer and one for
Machine Learning Engineer, most filed under the technical screen. None of
them states a level, and no intern or new grad report names it, so treat it
as a question a junior candidate could meet, not one they are known to get.</p>
<p>The API here follows
<a href="https://prachub.com/coding-questions/manage-gpu-credits-with-expiration" target="_blank" rel="noreferrer">Manage GPU credits with expiration</a>
(listed 4 August 2025): add a credit with an id, an amount, a timestamp and
an expiration, charge an amount at a timestamp drawing from the credits that
expire soonest, and get the balance at a timestamp, with calls that may
arrive in any time order.
<a href="https://prachub.com/coding-questions/implement-an-expiring-gpu-credits-ledger" target="_blank" rel="noreferrer">Implement an expiring GPU credits ledger</a>
(27 July 2025) adds that a credit is valid only while the time is before its
expiry and that a charge with too little balance fails and changes nothing.
<a href="https://prachub.com/coding-questions/implement-credit-ledger-with-out-of-order-timestamps" target="_blank" rel="noreferrer">Implement credit ledger with out-of-order timestamps</a>
(15 December 2025) says the balance at a time comes from every recorded
request up to that time, processed in time order, and that correctness
matters more than speed.</p>
<p>The reports disagree in places, and this version picks one answer for
each. A charge larger than the balance is declined whole, never applied in
part. Calls with the same timestamp apply in the order they arrived (one
report puts credits before charges instead). The split into two levels, the
limits and every example are this version's own. OpenAI's
<a href="https://openai.com/interview-guide/" target="_blank" rel="noreferrer">interview guide</a>
says engineering assessments look for well designed solutions, high quality
code, good performance and good test coverage, so expect to be asked for your
own test cases in the real round.</p>
`

export const openaiGpuCredits: Problem = {
  slug: 'openai-gpu-credits',
  title: 'GPU Credits That Expire',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['openai'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Design', 'Heap', 'Simulation', 'Event replay'],
  oopFocus: [
    'Spend from the credit that expires soonest, with a heap keyed on expiry',
    'Treat a declined charge as a no-op, checked before anything is taken',
    'Record calls and replay them in time order so late arrivals need no special case',
  ],
  summary:
    'A ledger of GPU credits that each expire: charges drain the soonest-expiring credit first and are declined whole when the balance is short, then the same calls arrive in any time order and the balance has to come out as if they had arrived in order.',
  source,
  description,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 20,
      title: 'Credits, charges, balance',
      goal: 'Soonest expiry first, and a short balance declines the charge',
      description: 'Add credits that expire, charge against them, and report the balance. Calls arrive in time order.',
      statement: `
<p>Implement the <code>GPUCredits</code> class:</p>
<ul>
  <li><code>GPUCredits()</code> starts with no credits.</li>
  <li><code>void addCredit(String creditId, int amount, int timestamp, int expiration)</code> adds a credit of <code>amount</code>, usable from <code>timestamp</code> up to, but not including, <code>timestamp + expiration</code>. <code>creditId</code> is a unique label. Nothing looks a credit up by it.</li>
  <li><code>void charge(int amount, int timestamp)</code> spends <code>amount</code> at <code>timestamp</code>. It takes from the usable credit that expires soonest, then the next soonest, until the amount is covered. A credit can be used in part. If the usable credits at that time add up to less than <code>amount</code>, the charge is declined and nothing changes.</li>
  <li><code>int getBalance(int timestamp)</code> returns the total still usable at <code>timestamp</code>.</li>
</ul>
<p>In this level calls arrive in time order: no call has a smaller
<code>timestamp</code> than the call before it.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>At most 2,000 calls are made in total.</li>
  <li><code>amount</code> and <code>expiration</code> are at least 1, and <code>amount</code> is at most 10<sup>6</sup>.</li>
  <li><code>timestamp</code> is between 0 and 10<sup>9</sup>.</li>
  <li>Every <code>creditId</code> is different.</li>
</ul>
<p><strong>Follow-up:</strong> the interviewer asks what each call costs.
Can a charge find the soonest-expiring credit without scanning all of
them?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Calls in any order',
      goal: 'The balance as if every call had arrived in time order',
      description: 'The same three methods, but a call can be dated earlier than calls already made.',
      statement: `
<p>The three methods keep their signatures. One rule changes: calls now
arrive in <strong>any</strong> time order. A credit or a charge dated
earlier than calls you have already seen can show up at any moment.</p>
<p><code>getBalance(timestamp)</code> must answer as if every credit and
charge recorded so far had happened in time order:</p>
<ul>
  <li>Take every recorded credit and charge whose timestamp is at most <code>timestamp</code>. Ignore the rest.</li>
  <li>Apply them from the earliest timestamp to the latest. Calls with the same timestamp apply in the order they arrived.</li>
  <li>Each charge is judged at its own moment in that order: it draws from the soonest-expiring usable credits, or is declined whole if they do not cover it.</li>
  <li>A credit dated after a moment is not usable at that moment.</li>
</ul>
<p>So a late call can change an answer you gave before: a credit that
arrives late can rescue a charge that was declined, and a charge that
arrives late can leave too little for a later one.</p>
<p><strong>Why this is harder.</strong> In level 1 you could apply each call
the moment it arrived and forget it. Now the outcome of a charge depends on
calls that have not arrived yet, so anything you applied early may be
wrong.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>At most 600 calls are made in total.</li>
  <li>The other limits are those of level 1.</li>
</ul>
<p><strong>Follow-up:</strong> one report says correctness matters more than
speed here, and another asks for about O(log n) per call. What would you
keep between queries so a call that does arrive in order costs no
replay?</p>
`,
    },
  ],
  hints: [
    'Level 1: a credit has three numbers that matter: when it starts, when it stops being usable, and how much is left.',
    'Before a charge or a balance at time t, throw away every credit with expiry at or before t. Then everything left is usable.',
    'Check the total before you take anything. If it is less than the charge, return without touching a single credit.',
    'A min-heap keyed on the expiry time gives you the soonest-expiring credit at the top, and the expired ones are always at the top too.',
    'Level 2: stop applying calls as they arrive. Store each one with its timestamp and its arrival number.',
    'For a balance at time t, sort the stored calls by timestamp, then arrival number, and run your level 1 logic over the ones dated t or earlier, starting from an empty ledger.',
    'In the replay a credit enters the heap when the replay reaches its timestamp, which is what keeps it out of charges dated before it.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Is a credit usable at the exact second it expires?</strong> No. The window is start included, end excluded. Ask, because half the bugs in this question sit on that boundary.</li>
  <li><strong>What happens when the balance is short?</strong> The reports disagree. Here the charge is declined whole. Say your choice out loud and write a test for it.</li>
  <li><strong>Which credit pays first?</strong> The one that expires soonest, so the least value is lost to expiry. Two credits that expire together can pay in either order: the balance comes out the same.</li>
  <li><strong>Can calls arrive late?</strong> That is the level 2 twist, and the interviewer may not volunteer it. Ask early, because it changes what you store.</li>
</ul>

<h3>Level 1: a heap of credits, soonest expiry on top</h3>
<p>With calls in time order you can apply each one as it arrives. Keep the
credits in a min-heap keyed on expiry time, plus a running total.</p>
<pre><code>import heapq

class GPUCredits:
    def __init__(self):
        self.credits = []   # [expires_at, remaining]
        self.balance = 0

    def _drop_expired(self, now):
        while self.credits and self.credits[0][0] &lt;= now:
            self.balance -= heapq.heappop(self.credits)[1]

    def addCredit(self, creditId, amount, timestamp, expiration):
        heapq.heappush(self.credits, [timestamp + expiration, amount])
        self.balance += amount

    def charge(self, amount, timestamp):
        self._drop_expired(timestamp)
        if amount &gt; self.balance:
            return                      # declined, nothing changes
        self.balance -= amount
        while amount &gt; 0:
            soonest = self.credits[0]
            used = min(amount, soonest[1])
            soonest[1] -= used
            amount -= used
            if soonest[1] == 0:
                heapq.heappop(self.credits)

    def getBalance(self, timestamp):
        self._drop_expired(timestamp)
        return self.balance</code></pre>
<p>Two things carry the solution. Expired credits are always at the top of
the heap, so dropping them is a loop on the top entry. And the decline check
runs before any credit is touched, so a failed charge cannot leave a half
spent ledger behind. Each call is O(log n) amortised, since every credit is
pushed once and popped once.</p>
<p>This version ignores the start of a credit's window. That is safe only
because calls arrive in time order: by the time anything asks about a time,
every recorded credit has already started.</p>

<h3>Level 2: record, then replay</h3>
<p>Once calls can arrive late, nothing applied early can be trusted. A
charge that succeeded may have to fail, and a charge that failed may have to
succeed. The simple and correct design is to stop applying calls at all.
Record them, and answer each balance by replaying from an empty ledger.</p>
<pre><code>def addCredit(self, creditId, amount, timestamp, expiration):
    self.calls.append((timestamp, len(self.calls), amount, timestamp + expiration))

def charge(self, amount, timestamp):
    self.calls.append((timestamp, len(self.calls), amount, None))

def getBalance(self, timestamp):
    credits, balance = [], 0
    for when, arrival, amount, expires_at in sorted(self.calls):
        if when &gt; timestamp:
            break
        balance = drop_expired(credits, balance, when)
        if expires_at is not None:
            heapq.heappush(credits, [expires_at, arrival, amount])
            balance += amount
        elif amount &lt;= balance:
            balance -= amount
            spend(credits, amount)
    return drop_expired(credits, balance, timestamp)</code></pre>
<p>The arrival number is the second sort key, so calls at the same timestamp
replay in the order they arrived, and it also keeps the sort from ever
comparing the remaining fields. A credit enters the heap only when the replay
reaches its timestamp. That is what stops a credit dated time 10 from paying
a charge dated time 5, the case level 1 never had to think about.</p>
<p>Each balance costs O(n log n) for n recorded calls. The reports say
correctness comes first, and this version is short enough to finish and
test.</p>

<h3>Common traps</h3>
<ul>
  <li>Treating a credit as usable at its expiry second. The window excludes its end.</li>
  <li>Taking from credits first and discovering the shortfall halfway. Then a declined charge has already eaten part of the balance.</li>
  <li>Draining the oldest credit first instead of the soonest to expire. A credit added later can expire sooner.</li>
  <li>Level 2: keeping the level 1 state and trying to patch it when a late call arrives. One late charge can flip every charge after it, so the patch turns into a replay anyway.</li>
  <li>Level 2: counting a credit dated after the query, or after a charge, as usable.</li>
  <li>Sorting by timestamp alone with an unstable sort or a comparator that reorders ties. Arrival order at the same timestamp is part of the answer.</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>Make in-order calls cheap again.</strong> Keep the live heap from level 1 along with the time it is valid up to. A call dated at or after that time applies directly. A call dated before it marks the state stale, and the next query rebuilds it by replaying once.</li>
  <li><strong>Many users.</strong> One ledger per user in a map. Nothing else changes.</li>
  <li><strong>Persist and restore.</strong> The recorded calls are the whole state. Write them out in arrival order and replay on load.</li>
  <li><strong>Tests.</strong> OpenAI's guide lists test coverage among what it looks for. Have cases ready for the expiry boundary, a charge across several credits, a declined charge, and one late credit and one late charge.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () => import('./openai-gpu-credits.tests.json').then((module) => module.default as TestCase[]),
}
