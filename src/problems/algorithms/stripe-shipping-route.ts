import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './stripe-shipping-route.leetcode.json'
import referenceJavaScript from './stripe-shipping-route.reference.js?raw'
import referencePython from './stripe-shipping-route.reference.py?raw'
import starterJavaScript from './stripe-shipping-route.starter.js?raw'
import starterPython from './stripe-shipping-route.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given a logistics partner's price list as one string,
<code>routes</code>: shipping <strong>lanes</strong> separated by commas, each
written <code>from:to:carrier:cost</code>. For example:</p>
<pre><code>"MX:CA:UPS:5,MX:US:FedEx:2,US:CA:DHL:4"</code></pre>
<ul>
  <li>A lane ships a package from country <code>from</code> to country <code>to</code> with <code>carrier</code>, for <code>cost</code>. Lanes run one way only: <code>US:UK</code> says nothing about UK to US.</li>
  <li>Spaces around a lane or around a field are not part of it: <code>"JP:KR:DHL:8, KR:SG:UPS:4"</code> is valid.</li>
  <li>Country codes and carriers are letters, compared exactly, case included. <code>from</code> and <code>to</code> always differ.</li>
  <li>Several carriers may serve the same pair of countries, at different prices. No lane appears twice.</li>
  <li><code>cost</code> is a whole number from 1 to <code>10<sup>6</sup></code>. An empty string means no lanes.</li>
</ul>
<p><code>source</code> and <code>target</code> are always different.</p>
<p>Implement the following methods in the provided <code>Solution</code> class
(top-level functions in JavaScript). Each level adds one method.</p>
`

const source = `
<p>A Stripe Software Developer Intern candidate in Memphis (Glassdoor review
RVW95073453, February 2025, on page 4 of the
<a href="https://www.glassdoor.com/Interview/Stripe-Software-Engineer-Intern-Interview-Questions-EI_IE671932.0,6_KO7,31_IP4.htm" target="_blank" rel="noreferrer">Glassdoor intern interview list</a>)
had two coding questions in one hour. One was this string: currency pairs
joined by colons with a shipping method and a number, entries separated by
commas, and a method to convert an amount from one currency to another.</p>
<p>The same string opens a
<a href="https://leetcode.com/discuss/post/6006563/" target="_blank" rel="noreferrer">November 2024 phone screen report on LeetCode Discuss</a>
(an experienced hire) in four parts: direct conversions only, then the cost
and shipping methods with at most one hop, then the cheapest such route,
then a fourth part the candidate did not reach. Two other 2024 reports give
the shipping form used here, a cost to send a package from one country to
another: one from
<a href="https://leetcode.com/discuss/post/5647506/" target="_blank" rel="noreferrer">August 2024</a>
(the direct cost, then the total through an intermediate country) and one
from
<a href="https://leetcode.com/discuss/post/5883672/" target="_blank" rel="noreferrer">October 2024</a>
(the same two parts).</p>
<p>Levels 1 and 2 follow those parts, with level 2 asking for the cheapest
route as the November 2024 report's third part does. Level 3, any number of
stops, is not in any report. It is the natural next part, and it is Dijkstra,
which a 2024 Stripe intern report from India also mentions. Returning the
lanes as strings, -1 and the empty list for no route, and the guarantee that
the cheapest route is unique are this version's choices.</p>
<p>The currency form multiplies rates along a route instead of adding costs.
<em>Currency Exchange</em> on this site covers that version.</p>
`

export const stripeShippingRoute: Problem = {
  slug: 'stripe-shipping-route',
  title: 'Shipping Routes',
  difficulty: 'Medium',
  budgetMinutes: 45,
  companies: ['stripe'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Parsing', 'Hash table', 'Graphs', 'Dijkstra'],
  oopFocus: [
    'Parse the string into lane records once, with every field trimmed',
    'Index lanes by origin so each question reads only the lanes it needs',
    'Remember how you reached each country, so the route falls out of the search',
  ],
  summary:
    "A Stripe phone screen staple: parse a string of shipping lanes, give the direct cost, then the cheapest route with one stop, then with any number of stops.",
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Direct cost',
      goal: 'Parse the lanes and pick the cheapest direct one',
      description: 'Ship straight from source to target.',
      statement: `
<p>Implement <code>directCost(routes, source, target)</code>. Return the cost
of the cheapest lane that goes directly from <code>source</code> to
<code>target</code>, or <code>-1</code> if there is none.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>At most <code>2 * 10<sup>4</sup></code> lanes and <code>2000</code> countries.</li>
</ul>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'At most one stop',
      goal: 'Combine the cheapest leg in and the cheapest leg out of each middle country',
      description: 'A package may now change carriers once, in a third country.',
      statement: `
<p>Implement <code>cheapestRoute(routes, source, target)</code>. A
<strong>route</strong> is either one lane from <code>source</code> to
<code>target</code>, or two lanes: <code>source</code> to some country
<code>X</code>, then <code>X</code> to <code>target</code>. Its cost is the
sum of its lanes.</p>
<ul>
  <li>Return the cheapest route as its lanes, in travel order, each written <code>"from:to:carrier:cost"</code> with no spaces.</li>
  <li>Return <code>[]</code> if no route of one or two lanes exists.</li>
  <li>The tests guarantee the cheapest route is unique.</li>
</ul>
<!-- examples -->
<p><strong>Follow-up:</strong> can you solve it in <code>O(n)</code> time for
<code>n</code> lanes?</p>
`,
    },
    {
      level: 3,
      minutes: 20,
      title: 'Any number of stops',
      goal: 'Run Dijkstra and rebuild the route from the lane that reached each country',
      description: 'A package may now change carriers as often as it likes.',
      statement: `
<p>Implement <code>cheapestRouteAnyStops(routes, source, target)</code>. All
level 2 rules still apply, but a route may now use any number of lanes, each
starting where the previous one ended.</p>
<ul>
  <li>Return the cheapest route's lanes in travel order, in the same format, or <code>[]</code> if <code>target</code> cannot be reached.</li>
  <li>The tests guarantee the cheapest route is unique.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>All costs are positive, and the lanes may form cycles.</li>
</ul>
`,
    },
  ],
  hints: [
    'Split on commas, skip empty pieces, strip each lane, split it on colons and strip each field. Keep the cost as an integer.',
    'Level 1 is a min over the lanes whose from and to match. Start from "none found", not from 0.',
    'For level 2, one pass can record the cheapest lane from source into each country and the cheapest lane from each country into target. A middle country X gives the route in[X] then out[X].',
    'Do not forget the direct lane in level 2. A stop is only worth it when it is cheaper.',
    'For level 3, run Dijkstra from source with a heap of (cost so far, country). When a lane improves a country, store that lane as how you reached it. Walk those lanes back from target, then reverse.',
  ],
  editorial: `
<h3>Parse once, into records</h3>
<pre><code>legs = []
for entry in routes.split(','):
    if entry.strip():
        origin, dest, carrier, cost = (p.strip() for p in entry.split(':'))
        legs.append((origin, dest, carrier, int(cost)))</code></pre>
<p>The reports say the same thing: the string is where time goes, so write
this first, print it, and then never look at the string again.</p>

<h3>Level 1</h3>
<p>Filter the lanes with the right ends and take the minimum. With several
carriers on one lane the cheapest wins, and an empty filter is
<code>-1</code>.</p>

<h3>Level 2: index, do not pair</h3>
<p>Trying every pair of lanes works and is <code>O(n<sup>2</sup>)</code>. But
a two-lane route is fixed by its middle country <code>X</code>, and for a
given <code>X</code> the best route uses the cheapest lane into it and the
cheapest lane out of it. One pass builds both maps:</p>
<pre><code>if origin == source:
    into[dest] = cheaper of into.get(dest) and this lane
if dest == target:
    out_of[origin] = cheaper of out_of.get(origin) and this lane</code></pre>
<p>Then compare the direct lane with <code>into[X] + out_of[X]</code> for
every <code>X</code> in both maps. <code>O(n)</code>.</p>

<h3>Level 3: Dijkstra with a back pointer</h3>
<pre><code>dist, came_by = {source: 0}, {}
heap = [(0, source)]
while heap:
    spent, country = heappop(heap)
    if spent &gt; dist[country]:
        continue
    if country == target:
        break
    for leg in out_of[country]:
        total = spent + leg[3]
        if total &lt; dist.get(leg[1], inf):
            dist[leg[1]] = total
            came_by[leg[1]] = leg
            heappush(heap, (total, leg[1]))</code></pre>
<p>Costs are positive, so the first time <code>target</code> leaves the heap
its cost is final. The route is the chain of <code>came_by</code> lanes from
<code>target</code> back to <code>source</code>, reversed.
<code>O((n + c) log n)</code> for <code>n</code> lanes and <code>c</code>
countries. A BFS that ignores costs, or a greedy walk that always takes the
cheapest next lane, both fail on the hidden cases.</p>

<h3>Common traps</h3>
<ul>
  <li>Splitting on <code>", "</code>. Some strings have spaces after commas and some do not.</li>
  <li>Treating lanes as two way.</li>
  <li>Comparing costs as strings: <code>"10" &lt; "9"</code>.</li>
  <li>In level 2, keeping the first lane into a country instead of the cheapest.</li>
  <li>In level 3, storing only the previous country rather than the lane. With two carriers between the same countries, the country alone does not say which lane you took.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Currency conversion instead of shipping.</strong> Multiply rates instead of adding costs, and maximise. With rates above 1 a cycle can grow money forever, so ask whether cycles exist before reaching for Dijkstra.</li>
  <li><strong>At most k stops.</strong> Bellman-Ford limited to k + 1 rounds, as in LeetCode 787.</li>
  <li><strong>Ties.</strong> Prefer fewer lanes, then a carrier order the business picks. Put the rule in the heap key.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./stripe-shipping-route.tests.json').then((module) => module.default as TestCase[]),
}
