import type { Problem, TestCase } from '../types'
import referencePython from './servicenow-delivery-dispatch.reference.py?raw'
import runnerPython from './servicenow-delivery-dispatch.runner.py?raw'
import starterPython from './servicenow-delivery-dispatch.starter.py?raw'

const description = `
<h3>The idea</h3>
<p>You run dispatch for a food delivery app. A customer places an
<strong>order</strong> at a restaurant. Dispatch gives it to the nearest free
delivery <strong>partner</strong>. If nobody is free, the order waits in line
until someone is.</p>

<p>This problem has two parts, like the real interview. Part 1 is matching and
the waiting line. Part 2 is the follow-up the interviewer asks next, and it
opens once Part 1 passes.</p>

<pre><code>class Dispatcher:
    def __init__(self, reach)
    def add_partner(self, name, x, y) -&gt; bool
    def place(self, order_id, x, y) -&gt; str | None
    def deliver(self, order_id, x, y) -&gt; str | None
    def cancel(self, order_id) -&gt; bool
    def status(self, order_id) -&gt; str
    def partner_of(self, order_id) -&gt; str | None
    def free(self) -&gt; list[str]</code></pre>

<h3>The map</h3>
<ul>
  <li>Places are points <code>(x, y)</code> with whole number coordinates. They can be negative.</li>
  <li>The distance between two points is <code>|x1 - x2| + |y1 - y2|</code>, like walking city blocks.</li>
  <li><code>reach</code> is a whole number, 0 or more. Part 2 uses it.</li>
</ul>

<h3>Partners and orders</h3>
<ul>
  <li>A partner is <strong>free</strong> or carries exactly one order. A partner stays where they are until they deliver.</li>
  <li>An order is <code>'waiting'</code>, <code>'assigned'</code>, <code>'delivered'</code> or <code>'cancelled'</code>. It starts waiting or assigned and only moves forward.</li>
  <li>Names and order ids are non-empty strings with no spaces, compared exactly.</li>
  <li>The tests check every return value and the exact message of every <code>ValueError</code>.</li>
</ul>
`

export const servicenowDeliveryDispatch: Problem = {
  slug: 'servicenow-delivery-dispatch',
  title: 'Delivery Dispatch',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['servicenow'],
  category: 'classic',
  group: 'modelling',
  topics: ['Modelling', 'Allocation', 'State transitions', 'Queues'],
  oopFocus: [
    'Let an order own its status and move it only forward',
    'Send every "a partner is free" event down one path',
    'Keep the matching rule in one place so it can change alone',
  ],
  summary:
    'Give each food order to the nearest free delivery partner, queue the rest, and hand queued orders out as partners free up. Then only match partners close enough to make it in time.',
  description,
  source: `
<p>ServiceNow asked this as low level design. An IC2 candidate
(<a href="https://takeuforward.org/community/interview-experiences/servicenow-ic2-software-engineer-interview-experience-selected" target="_blank" rel="noreferrer">takeuforward</a>,
2026, selected) designed a Zomato or Swiggy style food delivery platform:
restaurant, customer, partner and order entities, order status transitions,
assigning partners to orders, and what happens when two orders race for one
partner. An older IC1/IC2 round
(<a href="https://leetcode.com/discuss/post/453948/servicenow-idc-ic-12-hyderabad-india-selected/" target="_blank" rel="noreferrer">LeetCode Discuss</a>)
was a director asking for a Domino's delivery system that assigns the delivery
person under a 30 minute limit, with every edge case covered.</p>
<p>The partner assignment is the part you can actually code in an interview,
so that is what this problem judges. Expect to be asked why each class owns
what it owns while you write it.</p>
`,
  levels: [
    {
      level: 1,
      minutes: 25,
      title: 'Match and queue',
      goal: 'Nearest free partner, a waiting line, deliver and cancel',
      description: 'Give each order to the nearest free partner, and let waiting orders go out as partners free up.',
      statement: `
<h3>Part 1: match and queue</h3>
<p>Build the dispatcher. It starts with no partners and no orders.</p>

<h3>Part 1 rule</h3>
<ul>
  <li>Every Part 1 test passes a <code>reach</code> larger than any distance in that test, so reach never stops a match. You can store it and ignore it for now.</li>
</ul>

<h3>The one rule that runs everywhere</h3>
<p>Whenever a partner <strong>becomes free</strong> (they are added, they
deliver, or their order is cancelled) they take the <strong>oldest</strong>
waiting order, the one placed first. If no order is waiting they stay free.</p>

<h3>add_partner(name, x, y)</h3>
<p>Add a free partner at <code>(x, y)</code> and return <code>True</code>. If the
name is taken, return <code>False</code> and change nothing.</p>

<h3>place(order_id, x, y)</h3>
<p>Place an order at a restaurant at <code>(x, y)</code>. Return the name of the
partner who gets it, or <code>None</code>.</p>
<ul>
  <li>If the id is already used, by any order, raise <code>ValueError('order already exists')</code>.</li>
  <li>The order goes to the free partner nearest the restaurant. A tie goes to the smaller name. The order is now <code>'assigned'</code>.</li>
  <li>If no partner is free, the order is <code>'waiting'</code> and <code>place</code> returns <code>None</code>.</li>
</ul>

<h3>deliver(order_id, x, y)</h3>
<p>The partner drops the order at the customer's door, <code>(x, y)</code>.</p>
<ul>
  <li>Unknown id: <code>ValueError('unknown order')</code>.</li>
  <li>The order is not <code>'assigned'</code>: <code>ValueError('order is not out for delivery')</code>.</li>
  <li>Otherwise the order is <code>'delivered'</code>, the partner now stands at <code>(x, y)</code> and is free, and they take the oldest waiting order. Return that order's id, or <code>None</code>.</li>
</ul>

<h3>cancel(order_id)</h3>
<ul>
  <li>Unknown id: <code>ValueError('unknown order')</code>.</li>
  <li>A waiting order becomes <code>'cancelled'</code>. Return <code>True</code>.</li>
  <li>An assigned order becomes <code>'cancelled'</code>, and its partner is free where they stand, and takes the oldest waiting order. Return <code>True</code>.</li>
  <li>A delivered or cancelled order does not change. Return <code>False</code>.</li>
</ul>

<h3>status(order_id) and partner_of(order_id)</h3>
<ul>
  <li><code>status</code> returns the order's state.</li>
  <li><code>partner_of</code> returns the partner who carries or delivered the order. It returns <code>None</code> for a waiting or cancelled order.</li>
  <li>Both raise <code>ValueError('unknown order')</code> for an unknown id.</li>
</ul>

<h3>free()</h3>
<p>The names of the free partners, sorted. <code>[]</code> if none.</p>

<h3>Example</h3>
<pre><code>hub = Dispatcher(100)
hub.add_partner('ann', 0, 0)    # True
hub.add_partner('bob', 5, 5)    # True
hub.place('o1', 4, 4)           # 'bob', 2 away against ann's 8
hub.place('o2', 1, 0)           # 'ann'
hub.place('o3', 2, 2)           # None, nobody is free
hub.status('o3')                # 'waiting'
hub.free()                      # []
hub.deliver('o2', 3, 3)         # 'o3', ann is free and takes it
hub.partner_of('o3')            # 'ann'
hub.cancel('o1')                # True, bob is free again
hub.free()                      # ['bob']
hub.partner_of('o1')            # None</code></pre>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Only partners in reach',
      goal: 'A partner too far away never takes the order',
      description: 'The follow-up: a partner only takes an order they can reach in time.',
      statement: `
<h3>Part 2: only partners in reach</h3>
<p>The interviewer's follow-up: "We promise delivery in 30 minutes. A partner
across town cannot make that, so they should not get the order, even if they
are the only one free."</p>
<p>The methods stay the same. One rule is new.</p>

<h3>What changes</h3>
<ul>
  <li>A partner can only take an order whose restaurant is within <code>reach</code> of where the partner stands: distance <code>&lt;= reach</code>.</li>
  <li><code>place</code> picks the nearest free partner <strong>in reach</strong>, ties by name. If none is in reach, the order waits, even when partners are free.</li>
  <li>A partner who becomes free takes the oldest waiting order <strong>in reach</strong>. Older orders out of reach are skipped and keep waiting.</li>
  <li>So free partners and waiting orders can now exist at the same time. Nothing re-checks them later on its own: a waiting order only goes out when <code>place</code> or "becomes free" finds it.</li>
</ul>

<h3>Example</h3>
<pre><code>hub = Dispatcher(5)
hub.add_partner('ann', 0, 0)    # True
hub.place('o1', 10, 0)          # None, ann is 10 away
hub.place('o2', 2, 0)           # 'ann'
hub.deliver('o2', 8, 0)         # 'o1', ann is now 2 away from it
hub.add_partner('bob', 0, 0)    # True, nothing in reach is waiting
hub.place('o3', 20, 20)         # None, bob is too far
hub.place('o4', 1, 1)           # 'bob'
hub.status('o3')                # 'waiting'</code></pre>
`,
    },
  ],
  hints: [
    'Two classes carry the state. A Partner knows where it is and which order it carries. An Order knows its spot, its status, its partner and when it was placed. The Dispatcher only holds two dicts and the rules.',
    'Keep a counter of orders placed and store it on each order. The oldest waiting order is then the waiting order with the smallest counter. Do not trust dict order once orders start leaving.',
    'Write one helper for "this partner just became free": find the oldest waiting order, assign it, return its id. Call it from add_partner, deliver and cancel. Three copies of that logic is how one of them ends up wrong.',
    'Pick the partner with min over (distance, name). The name in the key breaks the tie.',
    'Cancel frees the partner where they stand. Only deliver moves a partner.',
    'Part 2: add the reach test to the two filters, the free partners in place and the waiting orders in the helper. If both already live in one spot each, the follow-up is two small edits.',
  ],
  editorial: `
<h3>Part 1: one path for "a partner is free"</h3>
<p>The whole design turns on one event. A partner becomes free in three
places: when they join, when they deliver, and when their order is cancelled.
Each time, the same thing must happen, so it lives in one helper:</p>

<pre><code>def _take_next(self, partner):
    waiting = [o for o in self._orders.values()
               if o.status == 'waiting'
               and partner.distance(o.x, o.y) &lt;= self._reach]
    if not waiting:
        return None
    order = min(waiting, key=lambda o: o.seq)
    self._assign(order, partner)
    return order.id</code></pre>

<ul>
  <li><code>seq</code> is a counter set when the order is placed. The oldest waiting order is the smallest one, whatever has left the dict before it.</li>
  <li><code>_assign</code> sets both sides, <code>order.partner</code> and <code>partner.order</code>, in one place, so they never disagree.</li>
  <li><code>place</code> filters free partners and takes <code>min</code> by <code>(distance, name)</code>.</li>
  <li>Status only moves forward: waiting or assigned, then delivered or cancelled. <code>deliver</code> checks for assigned before anything else.</li>
</ul>
<p>The common slip is cancel. A cancelled assigned order has to free its
partner, and that partner has to pick up the next waiting order. A solution
that only flips the status leaves the partner stuck and a waiting order
forgotten.</p>

<h3>Part 2: the rule lands in two filters</h3>
<p>Reach only changes which partner may take which order. If matching already
sits in <code>place</code> and in <code>_take_next</code>, the follow-up is a
distance test in each. The reference above already has it: with a huge reach
the test is always true, which is why Part 1 could ignore it.</p>
<ul>
  <li>An older order out of reach is skipped, not blocking. The partner takes the oldest one they can reach.</li>
  <li>Free partners and waiting orders can sit side by side now. That is correct: nothing in reach means nothing happens until the next place or delivery.</li>
</ul>

<h3>What else they might ask</h3>
<ul>
  <li><strong>Two orders race for one partner.</strong> In one process this cannot happen. Across servers, the claim has to be atomic: a conditional update like <code>UPDATE partners SET order_id = ? WHERE id = ? AND order_id IS NULL</code>, and the loser tries the next partner.</li>
  <li><strong>Picked up.</strong> Add a state between assigned and delivered. Cancel is allowed before pickup only.</li>
  <li><strong>Batching.</strong> One partner carries two orders from the same restaurant.</li>
  <li><strong>The tables.</strong> orders(id, restaurant, customer, status, partner_id, placed_at) and partners(id, x, y, order_id), with an index on (status, placed_at) for the waiting line.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./servicenow-delivery-dispatch.tests.json').then((module) => module.default as TestCase[]),
}
