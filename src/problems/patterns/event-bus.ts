import type { Problem, TestCase } from '../types'
import referencePython from './event-bus.reference.py?raw'
import runnerPython from './event-bus.runner.py?raw'
import starterPython from './event-bus.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement an event bus. Handlers subscribe to a topic, and publishing a topic
calls every handler subscribed to it, in priority order. Also implement the
four handler classes the tests use.</p>

<p>The test harness also subscribes its own handler, at several priorities and
on the wildcard topic. It inherits from nothing in the starter and has exactly
this interface:</p>

<pre><code>class SpyHandler:
    name: str
    entries: list[str]
    def __init__(self, name)
    def handle(self, topic, payload) -&gt; None</code></pre>

<p>Its <code>handle</code> appends <code>'spy:&lt;topic&gt;:&lt;payload&gt;'</code>
to <code>entries</code>.</p>

<p>Implement the following classes:</p>

<pre><code>class EventBus:
    def __init__(self)
    def subscribe(self, topic, handler, priority=0) -&gt; str
    def unsubscribe(self, token) -&gt; bool
    def publish(self, topic, payload) -&gt; int
    def count(self, topic) -&gt; int
    def topics(self) -&gt; list[str]
    def failures(self) -&gt; int


class Recorder:
    def __init__(self, name)
    def handle(self, topic, payload) -&gt; None


class Failing:
    def __init__(self, name)
    def handle(self, topic, payload) -&gt; None


class Unsubscriber:
    def __init__(self, name, bus, target)
    def handle(self, topic, payload) -&gt; None


class Resubscriber:
    def __init__(self, name, bus, topic, handler)
    def handle(self, topic, payload) -&gt; None</code></pre>

<h3>Handlers</h3>
<ul>
  <li>Every handler has a <code>name</code> attribute and an <code>entries</code> list that starts empty. The tests read <code>entries</code> directly.</li>
  <li>The bus delivers an event by calling <code>handler.handle(topic, payload)</code>, where <code>topic</code> is the topic that was published.</li>
</ul>

<h3>Subscriptions and tokens</h3>
<ul>
  <li>Each call to <code>subscribe</code> creates one subscription and returns its token.</li>
  <li>Tokens are <code>'s1'</code>, <code>'s2'</code>, <code>'s3'</code> and so on, numbered from 1 in the order of <code>subscribe</code> calls on this bus.</li>
  <li>A token number is never reused. After <code>unsubscribe('s1')</code>, the next token still takes the next number.</li>
  <li>The topic <code>'*'</code> is the wildcard. A subscription on <code>'*'</code> receives every published event.</li>
  <li>The same handler may be subscribed more than once, on the same topic or on different topics. Each subscription is separate.</li>
</ul>

<h3>Delivery order</h3>
<ul>
  <li>Publishing <code>topic</code> reaches every subscription on <code>topic</code> and every subscription on <code>'*'</code>.</li>
  <li>Higher priority runs first. Priorities may be negative.</li>
  <li>Subscriptions with equal priority run in the order they were made.</li>
  <li>Wildcard subscriptions are sorted together with the others by the same two rules. They are not delivered in a separate pass.</li>
  <li>A handler subscribed more than once receives the event once per matching subscription.</li>
  <li>Publishing the topic <code>'*'</code> itself reaches only the subscriptions on <code>'*'</code>, once each.</li>
</ul>

<h3>Changes during a dispatch</h3>
<p>A handler may subscribe or unsubscribe while <code>publish</code> is still running.</p>
<ul>
  <li>The list of recipients is fixed before the first handler runs. A subscription made during the dispatch does not receive the current event. It receives later events.</li>
  <li>A subscription removed by an earlier handler in the same dispatch is skipped. Its handler does not run and is not counted.</li>
  <li>Removing a subscription whose handler already ran in this dispatch, including a handler removing its own subscription, does not change the current dispatch. That handler is counted.</li>
</ul>

<h3>Failures</h3>
<ul>
  <li>If a handler raises an exception, the bus catches it, adds 1 to the failure count, and continues with the next recipient.</li>
  <li>A handler that raised counts as having run.</li>
  <li>No handler exception propagates out of <code>publish</code>.</li>
</ul>

<h3>Extensibility requirement</h3>
<p>The bus must accept any handler object that has
<code>handle(topic, payload)</code>, including the harness's own handler. It
must not check the type of a handler or use anything on it other than
<code>handle</code>.</p>

<h3>EventBus.subscribe(topic, handler, priority=0)</h3>
<p>Register <code>handler</code> on <code>topic</code> and return the new token, for example <code>'s1'</code>.</p>
<p>Requirements:</p>
<ul>
  <li><code>topic</code> may be <code>'*'</code>.</li>
  <li><code>priority</code> defaults to <code>0</code>.</li>
</ul>

<h3>EventBus.unsubscribe(token)</h3>
<p>Remove the subscription with this token.</p>
<p>Requirements:</p>
<ul>
  <li>Return <code>True</code> when a subscription was removed.</li>
  <li>Return <code>False</code> when the token is unknown or was already removed.</li>
  <li>Return the <code>bool</code> values <code>True</code> and <code>False</code>, not other truthy or falsy values.</li>
</ul>

<h3>EventBus.publish(topic, payload)</h3>
<p>Deliver the event and return how many handlers ran.</p>
<p>Requirements:</p>
<ul>
  <li>Follow the delivery order, dispatch and failure rules above.</li>
  <li>Return <code>0</code> when no subscription matches. This is not an error.</li>
</ul>

<h3>EventBus.count(topic)</h3>
<p>Return the number of current subscriptions on exactly <code>topic</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Wildcard subscriptions are not counted for other topics.</li>
  <li><code>count('*')</code> returns the number of wildcard subscriptions.</li>
</ul>

<h3>EventBus.topics()</h3>
<p>Return every topic that has at least one current subscription, each once, sorted ascending.</p>
<p>Requirements:</p>
<ul>
  <li><code>'*'</code> is included when a wildcard subscription exists. It sorts before letters.</li>
  <li>Return <code>[]</code> when there are no subscriptions.</li>
</ul>

<h3>EventBus.failures()</h3>
<p>Return how many handler calls have raised since the bus was created. The count never resets.</p>

<h3>Handler classes</h3>
<p>Each constructor takes <code>name</code> first. Each <code>handle(topic, payload)</code> does the following:</p>
<ul>
  <li><code>Recorder(name)</code>: appends <code>'&lt;topic&gt;:&lt;payload&gt;'</code> to <code>entries</code>, for example <code>'news:hello'</code>.</li>
  <li><code>Failing(name)</code>: appends <code>'raise'</code> to <code>entries</code>, then raises <code>RuntimeError</code>.</li>
  <li><code>Unsubscriber(name, bus, target)</code>: appends <code>'&lt;topic&gt;:&lt;payload&gt;'</code> to <code>entries</code>, then calls <code>bus.unsubscribe(target)</code>. <code>target</code> is a token.</li>
  <li><code>Resubscriber(name, bus, topic, handler)</code>: appends <code>'&lt;topic&gt;:&lt;payload&gt;'</code> for the published topic to <code>entries</code>, then calls <code>bus.subscribe(topic, handler)</code> with the topic given to its constructor and the default priority.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li>Topics and payloads are non-empty strings. Priorities are <code>int</code> values.</li>
</ul>

<h3>Important</h3>
<p>The tests compare every token returned by <code>subscribe</code>, the return
values of <code>publish</code>, <code>unsubscribe</code>, <code>count</code>,
<code>topics</code> and <code>failures</code>, and the full
<code>entries</code> list of every handler.</p>
<p>Looping over the live subscriptions during a dispatch fails the tests,
because a subscription added by a handler then receives the current event.</p>

<h3>Example</h3>
<pre><code>bus = EventBus()
a = Recorder('a')

bus.subscribe('news', a)       # 's1'
bus.publish('news', 'hello')   # 1
bus.count('news')              # 1
bus.topics()                   # ['news']
bus.failures()                 # 0
bus.unsubscribe('s1')          # True</code></pre>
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
