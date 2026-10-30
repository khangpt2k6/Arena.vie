import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './microsoft-event-cooldown.leetcode.json'
import referenceJavaScript from './microsoft-event-cooldown.reference.js?raw'
import referencePython from './microsoft-event-cooldown.reference.py?raw'
import starterJavaScript from './microsoft-event-cooldown.starter.js?raw'
import starterPython from './microsoft-event-cooldown.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Implement <code>EventCooldown</code>, a gate in front of a stream of
events. Every event has a type, and each type has a
<strong>cooldown</strong>: after an event of that type is accepted, the next
one of the same type must wait. Later levels add a limit across all types
and a way to ask when a type will be free. Each level adds methods to the
same class.</p>

<p>Each case is two lines: the operations, then their arguments. The judge
builds the object with the first operation and calls the rest in order. The
expected output is each call's return value, with <code>null</code> for the
constructor and for methods that return nothing.</p>
`

const source = `
<p>A LeetCode Discuss
<a href="https://leetcode.com/discuss/post/7312991/" target="_blank" rel="noreferrer">interview report</a>
from October 2025, for the Microsoft Summer 2026 software engineering
internship in India, describes an "event cooldown system" in the first round:
per event type cooldowns over a stream of events, solved with a hash map of
the last successful timestamp per type. The same round had a graph question
and a project deep dive.</p>
<p>The report gives the idea, not the exact statement, so this one is
reconstructed. The boundary rule, the default cooldown and both later levels
are this version's choices. The global limit in level 2 is the rate limiter
the cooldown grows into, which 1point3acres also lists for Microsoft in
April 2026. Ask in the real round whether a rejected event restarts the
cooldown and whether an event exactly one cooldown later gets through.</p>
`

export const microsoftEventCooldown: Problem = {
  slug: 'microsoft-event-cooldown',
  title: 'Event Cooldown',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['microsoft'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Design', 'Hash map', 'Sliding window', 'Queue'],
  oopFocus: [
    'Store the last accepted time per type, not every event',
    'Change state only when an event is accepted',
    'Keep a sliding window as a queue of accepted times, trimmed from the front',
  ],
  summary:
    'Throttle a stream of typed events: a cooldown per type, then a global limit of k events per window, then report when a type will next be allowed.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Cooldowns',
      goal: 'One timestamp per type, updated only on success',
      description: 'Accept or reject each event by its type\'s cooldown.',
      statement: `
<p>Implement the following methods in the <code>EventCooldown</code>
class:</p>
<ul>
  <li><code>EventCooldown(int defaultCooldown)</code> starts with no events seen. Every type uses <code>defaultCooldown</code> until it is given its own.</li>
  <li><code>void setCooldown(string type, int cooldown)</code> sets the cooldown of <code>type</code>. A later call for the same type replaces it.</li>
  <li><code>boolean tryFire(string type, int time)</code> reports an event of <code>type</code> at <code>time</code>. If the type is not cooling down, accepts the event and returns <code>true</code>. Otherwise returns <code>false</code>.</li>
</ul>
<p>An event of type <code>t</code> at time <code>x</code> is accepted if:</p>
<ul>
  <li>no event of type <code>t</code> has been accepted yet, or</li>
  <li><code>x &gt;= last + cooldown</code>, where <code>last</code> is the time of the last accepted event of type <code>t</code> and <code>cooldown</code> is the current cooldown of <code>t</code>.</li>
</ul>
<p>So an event exactly one cooldown later is accepted, and a cooldown of
<code>0</code> never blocks. A rejected event changes nothing. In
particular, it does not restart the cooldown.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= defaultCooldown, cooldown &lt;= 10<sup>9</sup></code></li>
  <li><code>0 &lt;= time &lt;= 10<sup>9</sup></code>, and times never decrease from one call to the next.</li>
  <li><code>1 &lt;= type.length &lt;= 10</code>, letters and digits. Types are case sensitive.</li>
  <li>At most <code>10<sup>5</sup></code> calls per case.</li>
</ul>
`,
    },
    {
      level: 2,
      minutes: 20,
      title: 'Global limit',
      goal: 'A sliding window of accepted times across every type',
      description: 'Also cap how many events of any type get through per window.',
      statement: `
<p>Add one method. All level 1 rules still apply.</p>
<ul>
  <li><code>void setGlobalLimit(int limit, int window)</code> allows at most <code>limit</code> accepted events, of all types together, in any window of <code>window</code> time units.</li>
</ul>
<p>Once the limit is set, an event at time <code>x</code> is accepted only
if its type's cooldown allows it (as in level 1) and fewer than
<code>limit</code> accepted events have a time in
<code>(x - window, x]</code>. An event accepted at time <code>t</code> stops
counting at time <code>t + window</code>.</p>
<ul>
  <li>An event rejected by either limit is not accepted, so it starts no cooldown and takes no slot in the window.</li>
  <li>If <code>setGlobalLimit</code> is never called, only the cooldowns apply.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 constraints hold.</li>
  <li><code>setGlobalLimit</code> is called at most once, before the first <code>tryFire</code>.</li>
  <li><code>1 &lt;= limit &lt;= 10<sup>5</sup></code>, <code>1 &lt;= window &lt;= 10<sup>9</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> a hidden case fires 20,000 events into a
window that holds 12,000 of them, with a 300 ms limit. Counting the accepted
events in the window on every call gives the right answers but exceeds the
limit. Can you make each call O(1) amortized?</p>
`,
    },
    {
      level: 3,
      minutes: 10,
      stretch: true,
      title: 'Next allowed',
      goal: 'Turn both limits into a retry time',
      description: 'Report the earliest time a type would be accepted.',
      statement: `
<p>Add one method. All level 1 and 2 rules still apply.</p>
<ul>
  <li><code>int nextAllowed(string type, int time)</code> returns the earliest time <code>y &gt;= time</code> at which <code>tryFire(type, y)</code> would return <code>true</code>, assuming no other event is accepted in between. It accepts nothing and changes nothing.</li>
</ul>
<p>If the type would be accepted at <code>time</code> itself, return
<code>time</code>. Both limits apply: the type's cooldown and, if set, the
global window.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 and 2 constraints hold. Times keep not decreasing across <code>tryFire</code> and <code>nextAllowed</code> calls.</li>
</ul>
`,
    },
  ],
  hints: [
    'You never need an old event once a newer one of the same type has been accepted. A map from type to the time of its last accepted event is all level 1 needs.',
    'Only write to that map when you return true. Updating it on a rejected event makes a type that keeps retrying stay blocked forever.',
    'For the global limit, keep the accepted times in a queue. They arrive in order, so the ones that left the window are always at the front: pop while front <= time - window.',
    'After the pops, the window is full when the queue holds limit or more times. Check both limits before you record anything.',
    'For nextAllowed, the cooldown frees the type at last + cooldown. The window frees a slot when the limit-th newest accepted time leaves it, at queue[-limit] + window. The answer is the largest of those and time.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Does a rejected event restart the cooldown?</strong> No. Only accepted events count. If rejections reset the clock, a client that retries every second is locked out forever.</li>
  <li><strong>Is an event exactly one cooldown later allowed?</strong> Yes here: <code>x &gt;= last + cooldown</code>. The other choice is fine too, as long as you say it and test it.</li>
  <li><strong>What is the window?</strong> <code>(x - window, x]</code>, so an event at <code>t</code> stops counting at <code>t + window</code>. Sliding, not reset at fixed boundaries.</li>
  <li><strong>Do times arrive in order?</strong> Yes. That is what lets the window be a queue. Out of order events would need a sorted structure.</li>
  <li><strong>If the cooldown of a type changes, which value applies?</strong> The current one, measured from the last accepted event.</li>
</ul>

<h3>Level 1: one timestamp per type</h3>
<pre><code>class EventCooldown:
    def __init__(self, defaultCooldown):
        self.default = defaultCooldown
        self.cooldowns = {}      # type -&gt; its own cooldown
        self.last = {}           # type -&gt; time of its last accepted event

    def setCooldown(self, type, cooldown):
        self.cooldowns[type] = cooldown

    def tryFire(self, type, time):
        cooldown = self.cooldowns.get(type, self.default)
        if type in self.last and time &lt; self.last[type] + cooldown:
            return False
        self.last[type] = time
        return True</code></pre>
<p>That is the whole of the report's answer: a hash map of last successful
timestamps. Check <code>type in self.last</code> rather than reading a default
of 0, because an event at time 0 is a real event.</p>

<h3>Level 2: a sliding window as a queue</h3>
<p>The global limit cares about how many events got through recently, of any
type. Accepted times arrive in order, so keep them in a queue. Everything that
has left the window sits at the front, and trimming it costs O(1) amortized,
since each time is pushed once and popped once.</p>
<pre><code>from collections import deque

    # in __init__: self.limit = None

    def setGlobalLimit(self, limit, window):
        self.limit, self.window = limit, window
        self.accepted = deque()

    def tryFire(self, type, time):
        cooldown = self.cooldowns.get(type, self.default)
        if type in self.last and time &lt; self.last[type] + cooldown:
            return False
        if self.limit is not None:
            while self.accepted and self.accepted[0] &lt;= time - self.window:
                self.accepted.popleft()
            if len(self.accepted) &gt;= self.limit:
                return False
            self.accepted.append(time)
        self.last[type] = time
        return True</code></pre>
<p>The order matters: check both limits, then record in both. Recording the
cooldown before the global check fails would start a cooldown for an event
that never got through.</p>
<p>In JavaScript, <code>Array.prototype.shift</code> is O(n). Keep a head
index and move it forward instead, or the queue turns quadratic on the
hidden case.</p>

<h3>Level 3: when to come back</h3>
<p>Each limit frees the type at a known time. The cooldown frees it at
<code>last + cooldown</code>. The window, if full, frees a slot when the
oldest event that still matters leaves it: with <code>limit</code> slots,
that is the <code>limit</code>-th newest accepted time, plus
<code>window</code>. Nothing else is accepted in between by assumption, so the
answer is the largest of those two and <code>time</code>.</p>
<pre><code>    def nextAllowed(self, type, time):
        earliest = time
        if type in self.last:
            earliest = max(earliest, self.last[type] + self.cooldowns.get(type, self.default))
        if self.limit is not None:
            while self.accepted and self.accepted[0] &lt;= time - self.window:
                self.accepted.popleft()
            if len(self.accepted) &gt;= self.limit:
                earliest = max(earliest, self.accepted[-self.limit] + self.window)
        return earliest</code></pre>
<p>Once this exists, <code>tryFire</code> is just
<code>nextAllowed(type, time) == time</code> plus the two writes, which is how
the reference is written.</p>

<h3>Complexity</h3>
<p><code>setCooldown</code> and <code>setGlobalLimit</code> are O(1).
<code>tryFire</code> and <code>nextAllowed</code> are O(1) amortized. Memory
is O(types) for the maps plus O(limit) for the queue, since it never holds
more than <code>limit</code> times inside the window. (It can briefly hold
expired ones until the next call trims them.)</p>

<h3>Where this shows up in Azure Storage</h3>
<ul>
  <li><strong>Throttling.</strong> A storage account and each partition have throughput targets. Past them the service answers <code>503 Server Busy</code> or <code>500 Operation Timeout</code>, and the client is expected to back off. That is level 2 on the server side and level 3 on the client side.</li>
  <li><strong>Retry with exponential backoff.</strong> The Azure SDKs retry throttled calls with growing, jittered delays. When the server can say exactly when to come back (a <code>Retry-After</code> header), that beats guessing, which is what <code>nextAllowed</code> computes.</li>
  <li><strong>Token bucket instead of a window.</strong> A token bucket holds up to <code>b</code> tokens and refills at rate <code>r</code>, and each event spends one. It needs O(1) memory instead of a queue of up to <code>limit</code> times, and it allows short bursts. A sliding window log is exact. A fixed window counter is the cheapest and lets up to twice the limit through around a boundary. Say which one you would pick and why.</li>
  <li><strong>Many servers.</strong> One process can keep this in memory. Across a fleet, the counters live somewhere shared (a cache with atomic increments), or each server gets a slice of the limit. Either way the answer is approximate, and the interviewer mostly wants to hear that you see the tradeoff.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Updating the last timestamp on a rejected event. The type then stays blocked for as long as callers keep retrying.</li>
  <li>Off by one at the boundary: <code>&gt;</code> where the statement says <code>&gt;=</code>, or popping <code>&lt; time - window</code> instead of <code>&lt;=</code>.</li>
  <li>Treating a missing type as last fired at 0, which blocks the first event of a type at times below its cooldown.</li>
  <li>Recording the event in the cooldown map before the global check, or in the window queue when the cooldown rejected it.</li>
  <li>Counting the window with a scan over every accepted event. Correct, and O(n) per call.</li>
  <li>Using <code>shift()</code> on a JavaScript array as the queue.</li>
  <li>Using the earliest accepted time in the window, not the <code>limit</code>-th newest, for <code>nextAllowed</code>. They differ as soon as the queue holds more than <code>limit</code> entries.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Out of order events.</strong> Keep the window in a sorted structure and count with a binary search, or bucket time into seconds and keep a count per bucket.</li>
  <li><strong>Thread safety.</strong> <code>tryFire</code> is a read, check and write. Two threads can both pass the check before either records. Hold a lock around the whole method, or a lock per type for the cooldown plus an atomic counter for the window.</li>
  <li><strong>Memory for many types.</strong> A type whose last event is older than its cooldown can be dropped from the map, since it behaves like a type never seen.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./microsoft-event-cooldown.tests.json').then((module) => module.default as TestCase[]),
}
