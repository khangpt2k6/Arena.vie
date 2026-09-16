import type { Problem, TestCase } from '../types'
import referencePython from './event-bus.reference.py?raw'
import runnerPython from './event-bus.runner.py?raw'
import starterPython from './event-bus.starter.py?raw'

const description = `
<p>Design an event bus. Handlers register against a topic, and publishing a topic delivers the event to every handler registered for it. A handler may change the subscriptions, or raise, while a dispatch is still running, and the rules below say what happens then.</p>

<h3>The handler contract</h3>
<pre><code>name: str
def handle(self, topic: str, payload: str) -> None</code></pre>

<h3>EventBus</h3>
<pre><code>EventBus()
def subscribe(self, topic: str, handler, priority: int = 0) -> str
def unsubscribe(self, token: str) -> bool
def publish(self, topic: str, payload: str) -> int
def count(self, topic: str) -> int
def topics(self) -> list[str]
def failures(self) -> int</code></pre>
<ul>
  <li><code>subscribe(topic, handler, priority)</code> registers a handler and returns a token identifying that registration.</li>
  <li><code>unsubscribe(token)</code> returns <code>True</code> when a registration was removed, and <code>False</code> when the token is unknown or already removed.</li>
  <li><code>publish(topic, payload)</code> delivers the event and returns how many handlers ran.</li>
  <li><code>count(topic)</code> returns how many handlers are registered against that exact topic.</li>
  <li><code>topics()</code> returns every topic with at least one handler, sorted ascending.</li>
  <li><code>failures()</code> returns how many handler calls have raised since the bus was created.</li>
</ul>

<h3>The four handlers</h3>
<p>Each takes its <code>name</code> first and keeps an <code>entries</code> list, which the judge reads directly.</p>
<ul>
  <li><code>Recorder(name)</code> appends <code>'topic:payload'</code>.</li>
  <li><code>Failing(name)</code> appends <code>'raise'</code> and then raises <code>RuntimeError</code>.</li>
  <li><code>Unsubscriber(name, bus, target)</code> appends <code>'topic:payload'</code> and then calls <code>bus.unsubscribe(target)</code>.</li>
  <li><code>Resubscriber(name, bus, topic, handler)</code> appends <code>'topic:payload'</code> and then calls <code>bus.subscribe(topic, handler)</code>.</li>
</ul>

<h3>Tokens</h3>
<p>Tokens are <code>'s1'</code>, <code>'s2'</code> and so on, numbered from <code>1</code> in subscription order. A number is never reused, so a token released by <code>unsubscribe</code> does not come back on the next <code>subscribe</code>.</p>

<h3>Delivery order</h3>
<ul>
  <li>Higher priority runs first. A priority may be negative.</li>
  <li>Handlers at equal priority run in subscription order.</li>
  <li>The topic <code>'*'</code> is a wildcard, and a handler registered on it receives every event. Wildcard handlers take part in the same ordering as the exact topic handlers, by priority and then subscription order, rather than in a separate pass.</li>
  <li>A handler registered twice, on the same topic or on both a topic and the wildcard, receives the event once per registration.</li>
</ul>

<h3>Changes made during a dispatch</h3>
<ul>
  <li>The set of recipients is fixed before the first handler runs, so a handler that subscribes during a dispatch does not receive the event being published.</li>
  <li>A handler unsubscribed by an earlier handler in the same dispatch does not run, and is not counted in the return value.</li>
  <li>A handler may unsubscribe itself. It has already run, so the count includes it.</li>
</ul>

<h3>Failure</h3>
<p>A handler that raises does not stop the dispatch. The remaining handlers still receive the event, <code>failures()</code> rises by one, and the raising handler counts as having run. Nothing propagates out of <code>publish</code>.</p>

<h3>Extensibility requirement</h3>
<p>The judge registers a handler it wrote itself, at several priorities. It inherits from nothing in the starter and has exactly <code>name</code>, <code>entries</code> and <code>handle</code>. A bus that names a concrete handler class, or reaches for anything else on a handler, fails those cases.</p>

<h3>Output format</h3>
<pre><code>handler entry -> f'{topic}:{payload}'
Failing entry -> 'raise'
token         -> f's{n}'   # 's1', 's2'</code></pre>

<h3>Constraints</h3>
<ul>
  <li>Topics and payloads are plain strings. Priorities are <code>int</code>.</li>
  <li>Publishing a topic with no handlers returns <code>0</code> and is not an error.</li>
  <li><code>count('*')</code> counts the wildcard registrations, and <code>'*'</code> appears in <code>topics()</code> when one exists.</li>
</ul>
`

export const eventBus: Problem = {
  slug: 'event-bus',
  title: 'Event Bus',
  difficulty: 'Hard',
  budgetMinutes: 60,
  category: 'pattern',
  group: 'pluggable',
  topics: ['Observer', 'Publish subscribe', 'Priority', 'Open closed principle'],
  oopFocus: [
    'Decide the recipients before delivering, so the set cannot shift underneath',
    'Keep one failing collaborator from costing the others',
    'Accept handlers the bus knows nothing about',
  ],
  summary:
    'Build a publish subscribe bus with priorities, a wildcard topic, and correct behaviour when handlers subscribe, unsubscribe or fail during dispatch.',
  description,
  levels: [],
  hints: [
    'Decide the delivery order once, into a list, before calling anything. Iterating the live subscription structure is what breaks when a handler changes it.',
    'A snapshot alone is not enough. A handler removed by an earlier handler is still in your snapshot, so check it is still registered before calling it.',
    'Sort by `(-priority, sequence)`. Keeping a monotonic sequence number per subscription is what makes equal priorities stable.',
    'Store subscriptions in a dict keyed by token. Removal is then one step, and the still-registered check during dispatch is one step too.',
    'Wrap only the handler call in the try, not the bookkeeping around it, or a failure will skip your own counters.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What happens if a handler subscribes during dispatch?</strong> Ask. Delivering to it is defensible and it can recurse forever. Excluding it is the safe answer, and saying why is the point.</li>
  <li><strong>What if a handler unsubscribes another one?</strong> That handler must not receive the event. It is also the case that breaks the naive loop, so it is worth raising before writing code.</li>
  <li><strong>Does a failing handler stop the others?</strong> No. A bus that lets one subscriber break every other subscriber is worse than no bus.</li>
  <li><strong>Does publish propagate the exception?</strong> No, or every publisher has to wrap every call. Counting failures gives the caller a way to notice without a try.</li>
  <li><strong>Are ties in priority ordered?</strong> Say yes, in subscription order. "Unspecified" sounds harmless and turns into a flaky test the first time a dict ordering changes.</li>
</ul>

<h3>What kind of problem is this</h3>
<ul>
  <li>Observer with the coupling turned all the way down. The subject does not know its listeners, and the listeners do not know each other or the bus.</li>
  <li>The routing is a dictionary lookup. The design is entirely in the dispatch loop, and specifically in what the loop is allowed to assume about the collection it is walking.</li>
  <li>It is the clearest example there is of a general rule: never iterate a collection that the code inside the loop can change.</li>
</ul>

<h3>The snapshot, and why it is not sufficient</h3>
<pre><code>order = sorted(
    [sub for sub in self._subs.values() if sub.topic in (topic, WILDCARD)],
    key=lambda sub: (-sub.priority, sub.seq),
)

for sub in order:
    if sub.token not in self._subs:
        continue
    ran += 1
    ...</code></pre>
<ul>
  <li>Building <code>order</code> first solves two problems at once. Iterating <code>self._subs</code> directly would raise as soon as a handler subscribed or unsubscribed, and a handler that subscribed would be delivered to in the same dispatch.</li>
  <li>The snapshot alone is still wrong. A subscription removed by an earlier handler is <em>in</em> the snapshot, so without the membership check it would still be called after it had been cancelled.</li>
  <li>Those two lines are the whole problem. Everything else here is bookkeeping, and an implementation that has one without the other passes most tests and fails the interesting ones.</li>
</ul>

<h3>Ordering</h3>
<pre><code>key=lambda sub: (-sub.priority, sub.seq)</code></pre>
<ul>
  <li><code>-priority</code> gives descending priority while keeping <code>seq</code> ascending, which is what a single sort key needs. Sorting twice, or reversing, breaks the tie order.</li>
  <li><code>seq</code> is a counter that only ever increases. Using a list index instead breaks as soon as an unsubscribe shifts the indices.</li>
  <li>Wildcard handlers are pulled into the same list rather than run in a second pass. A separate pass means a low priority wildcard handler runs after a low priority exact handler regardless of the numbers, which is not what the priority means.</li>
</ul>

<h3>Failure containment</h3>
<pre><code>try:
    sub.handler.handle(topic, payload)
except Exception:
    self._failures += 1</code></pre>
<ul>
  <li>The try wraps only the call. Putting <code>ran += 1</code> inside it would lose the count for exactly the handlers that need explaining.</li>
  <li>Catching <code>Exception</code> rather than <code>BaseException</code> leaves <code>KeyboardInterrupt</code> and <code>SystemExit</code> alone, which is the difference between containing a fault and swallowing a shutdown.</li>
  <li>Counting rather than collecting is a deliberate simplification. A real bus would hand the exception to an error handler, which is one more collaborator and one more thing that can fail.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>subscribe</code>, <code>unsubscribe</code>: O(1).</li>
  <li><code>publish</code>: O(n log n) in the number of subscriptions, because it filters and sorts them all. Keeping a per topic list sorted on insert makes it O(k) in the matching handlers, at the cost of a second structure to keep in step.</li>
  <li><code>count</code> and <code>topics</code>: O(n) as written. Both are reporting methods rather than hot paths.</li>
  <li>Memory is O(n) in subscriptions. Note that the bus holds a strong reference to every handler, so a handler that is never unsubscribed is never collected. That is the standard listener leak.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Iterating the live subscription collection, which raises the moment a handler subscribes or unsubscribes.</li>
  <li>Taking a snapshot but not rechecking membership, so a cancelled handler still receives the event.</li>
  <li>Delivering to a handler that subscribed during the same dispatch, which can recurse without end.</li>
  <li>Running wildcard handlers as a second pass, so priority no longer orders all recipients.</li>
  <li>Using a list index as the tie breaker, which shifts under an unsubscribe.</li>
  <li>Letting an exception out of <code>publish</code>, so one bad handler denies the event to every handler after it.</li>
  <li>Reusing a token number after an unsubscribe, so a stale token silently cancels a new registration.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Weak references.</strong> Holding handlers weakly fixes the listener leak and introduces a new question: what happens when a handler is collected mid dispatch.</li>
  <li><strong>Topic hierarchies.</strong> <code>'order.created'</code> matching a subscription on <code>'order.*'</code> turns the dictionary lookup into a prefix match, and the wildcard stops being a special case.</li>
  <li><strong>Asynchronous delivery.</strong> Queueing events instead of calling handlers inline removes the reentrancy problem and creates ordering and backpressure problems.</li>
  <li><strong>Once only subscriptions.</strong> A handler that unsubscribes itself after the first event is a common enough need to belong in the bus, and it is exactly the self removal case.</li>
  <li><strong>Ordering guarantees across topics.</strong> Two publishes from inside a handler interleave with the outer dispatch, and saying what order the events arrive in is a real specification decision.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./event-bus.tests.json').then((module) => module.default as TestCase[]),
}
