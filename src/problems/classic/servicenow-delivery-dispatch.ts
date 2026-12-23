import type { Problem } from '../types'
import { testsFrom } from '../tests'
import referencePython from './servicenow-delivery-dispatch.reference.py?raw'
import runnerPython from './servicenow-delivery-dispatch.runner.py?raw'
import starterPython from './servicenow-delivery-dispatch.starter.py?raw'

const description = `
<h3>Your task</h3>
<p>Build <code>Dispatcher(reach)</code> for food deliveries. Each order needs one delivery partner. Assign a free partner when possible; otherwise keep the order waiting. The follow-up limits how far partners may travel to a restaurant.</p>
<h3>Partners, orders, and distance</h3>
<ul>
<li>A partner is free or carries one order. An order is waiting, assigned, delivered, or cancelled. Place uses restaurant coordinates; deliver uses the customer's drop-off coordinates.</li>
<li>Coordinates are integers, including negatives. Distance is <code>abs(x1 - x2) + abs(y1 - y2)</code>. A partner moves only when completing a delivery.</li>
<li>Reach is non-negative. Partner names are unique non-empty tokens. Every lookup names an order already placed; no unknown-id or duplicate-partner checks are needed.</li>
</ul>
<h3>Two common checks</h3>
<ul>
<li>An order id cannot be reused, including after delivery or cancellation. Only an assigned order can be delivered.</li>
<li>Focus on Order and Partner state and a shared assignment helper. No routing service, database, or concurrency implementation is required.</li>
</ul>
<pre><code>class Dispatcher:
    def __init__(self, reach)
    def add_partner(self, name, x, y) -&gt; bool
    def place(self, order_id, x, y) -&gt; str | None
    def deliver(self, order_id, x, y) -&gt; str | None
    def cancel(self, order_id) -&gt; bool
    def status(self, order_id) -&gt; str
    def partner_of(self, order_id) -&gt; str | None
    def free(self) -&gt; list[str]</code></pre>
<p>Part 1 is the main exercise. Part 2 is one follow-up using the same objects. Explain which class owns each piece of state as you code.</p>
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
<h3>Your task</h3>
<p>Assign the nearest free partner and keep a waiting queue. Part 1 uses a reach large enough for every match.</p>
<h3>Assignment rule</h3>
<ul>
<li>A newly placed order chooses the nearest free partner, breaking distance ties by partner name.</li>
<li>Whenever a partner becomes free by joining, delivering, or cancellation, assign them the oldest waiting order, using placement order. If none waits, they stay free.</li>
</ul>
<h3>Methods</h3>
<ul>
<li><code>add_partner(name, x, y)</code>: add the new partner, let them take a waiting order if any, and return <code>True</code>.</li>
<li><code>place(order_id, x, y)</code>: create the order at this restaurant. Return the assigned partner's name, or <code>None</code> and leave it waiting. Reusing an id raises <code>ValueError('order already exists')</code> unchanged.</li>
<li><code>deliver(order_id, x, y)</code>: complete the assigned order and move its partner to the drop-off point. The partner immediately takes the oldest waiting order. Return that next order's id, or <code>None</code>. A non-assigned order raises <code>ValueError('order is not out for delivery')</code> unchanged.</li>
<li><code>cancel(order_id)</code>: cancel a waiting or assigned order and return <code>True</code>. For an assigned order, free its partner at their current position and run the waiting-order rule. Already delivered or cancelled orders return <code>False</code>.</li>
<li><code>status(order_id)</code>: return its status string. <code>partner_of(order_id)</code>: return the assigned or delivering partner's name; return <code>None</code> for waiting or cancelled orders.</li>
<li><code>free()</code>: return free partner names sorted alphabetically, or <code>[]</code>.</li>
</ul>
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
<h3>Your task</h3>
<p>Follow-up: a partner can take an order only when the restaurant is within reach. Keep all methods.</p>
<h3>Update the two matching points</h3>
<ul>
<li>Place chooses the nearest free partner with distance <code>&lt;= reach</code>, still breaking ties by name. Without a match, the order waits.</li>
<li>A partner who becomes free takes the oldest waiting order within reach. Skip older out-of-reach orders; leave them waiting.</li>
<li>A distance exactly equal to reach is allowed. Reach 0 means the partner and restaurant must be at the same point.</li>
<li>Free partners and waiting orders may coexist. Assignment happens only during the methods above; no background matching or automatic travel is required.</li>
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

<h3>Optional discussion after the exercise</h3>
<p>These are conversation topics only; no extra implementation is required.</p>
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
  loadTests: testsFrom('servicenow-delivery-dispatch'),
}
