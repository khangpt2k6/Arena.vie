import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './openai-new-grad-oa.leetcode.json'
import referenceJavaScript from './openai-new-grad-oa.reference.js?raw'
import referencePython from './openai-new-grad-oa.reference.py?raw'
import starterJavaScript from './openai-new-grad-oa.starter.js?raw'
import starterPython from './openai-new-grad-oa.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Three short questions in the shape of one timed assessment. They do not
share any code. Implement the following methods in the provided
<code>Solution</code> class (top-level functions in JavaScript). Each level
adds one method.</p>
`

const source = `
<p>OpenAI's early career hiring is a full-time role, not an internship. The
2027 posting is
<a href="https://openai.com/careers/software-engineer-applied-emerging-talent-(2027)-san-francisco/" target="_blank" rel="noreferrer">Software Engineer, Applied Emerging Talent (2027)</a>,
for people with 0 to 1 years of experience. No 2026 or 2027 software
engineering intern report turned up, so every report used here is from a new
grad candidate.</p>
<p>Four 1point3acres posts from 7 and 8 October 2026, all by new grad
candidates with a master's degree, describe the timed assessment for that
role: a
<a href="https://www.1point3acres.com/interview/thread/1192183" target="_blank" rel="noreferrer">first question</a>
about finding where a walk ends or loops in a simple directed graph, a
<a href="https://www.1point3acres.com/interview/thread/1192184" target="_blank" rel="noreferrer">count of paths through four shop types in a town graph</a>,
a
<a href="https://www.1point3acres.com/interview/thread/1192185" target="_blank" rel="noreferrer">third question that simulates microorganisms</a>
and a
<a href="https://www.1point3acres.com/interview/thread/1192401" target="_blank" rel="noreferrer">fourth question</a>
whose title gives no topic. The post bodies need a login, so only the titles
and one line summaries were read. The posts do not name the test platform.</p>
<p>PracHub lists the same set under OpenAI with a New Grad tag, dated 3 and
6 October 2026:
<a href="https://prachub.com/coding-questions/follow-one-way-links-to-the-endpoint-node-or-the-last-node-before-a-loop-closes" target="_blank" rel="noreferrer">follow one-way links</a>,
<a href="https://prachub.com/coding-questions/cheapest-daily-shirt-colors-with-no-color-repeated-on-consecutive-days" target="_blank" rel="noreferrer">cheapest shirt colors</a>,
<a href="https://prachub.com/coding-questions/count-ordered-four-shop-road-paths-that-visit-one-shop-of-each-type" target="_blank" rel="noreferrer">four shop routes</a>
and
<a href="https://prachub.com/coding-questions/microorganism-eating-simulation-largest-survivor-after-left-to-right-rounds" target="_blank" rel="noreferrer">the microorganism simulation</a>.
PracHub files two of them as an online assessment and two as a technical
screen. Its full statements are locked, so only the one paragraph overviews
were read.</p>
<p>Reconstructed here: every input format, every limit and every example.
The tie rule in level 2 (the alphabetically first plan) is this version's
own, because the overview only says to return the chosen colors. The
microorganism question is left out. Its overview says each one may eat a
strictly smaller neighbour from a different family, in rounds resolved left
to right, but the exact rules are not public and guessing them would not be
practice for the real thing.</p>
`

export const openaiNewGradOa: Problem = {
  slug: 'openai-new-grad-oa',
  title: 'New Grad Assessment: Links, Shirts, Shop Routes',
  difficulty: 'Medium',
  budgetMinutes: 50,
  companies: ['openai'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Graphs', 'Dynamic programming', 'Counting', 'Arrays'],
  oopFocus: [
    'Follow a one-link-per-node graph with a visited set and stop one step before it repeats',
    'Fill a small DP table from the last day back so the plan reads off from the first day forward',
    'Count paths by their middle edge instead of walking every one',
  ],
  summary:
    'Three questions reported from the October 2026 new grad assessment: follow one-way links to where the walk ends or loops, pick the cheapest shirt color for each day with no color twice in a row, then count the routes that visit one shop of each of four types.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Follow the links',
      goal: 'Walk until the next step would repeat',
      description: 'Where a walk over one-way links ends, or the last node before it loops.',
      statement: `
<p>A network has <code>n</code> nodes numbered <code>0</code> to
<code>n - 1</code>. <code>links[i] = [from, to]</code> is a one-way link.
Every node has at most one outgoing link.</p>
<p>Implement <code>followLinks(n, links, start)</code>. Start on node
<code>start</code> and keep following the outgoing link of the node you are
on. Return the node where the walk stops:</p>
<ul>
  <li>If you reach a node with no outgoing link, the walk stops there. Return that node.</li>
  <li>If the next link leads to a node the walk has already visited, do not take it. Return the node you are on, the last one before the loop closes.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>n</code> is between 1 and 10<sup>5</sup>, and <code>start</code> is a valid node.</li>
  <li>No two links leave the same node. A link may point at its own node.</li>
  <li>Links arrive in no particular order.</li>
</ul>
`,
    },
    {
      level: 2,
      minutes: 20,
      title: 'Shirt colors',
      goal: 'Cheapest plan with no color twice in a row, and the plan itself',
      description: 'One shirt a day in blue, green or red, never the same color on consecutive days.',
      statement: `
<p>You buy one shirt a day. <code>prices[d] = [blue, green, red]</code> is
what each color costs on day <code>d</code>. You never buy the same color on
two consecutive days.</p>
<p>Implement <code>shirtColors(prices)</code>. Return the plan with the
lowest total price as a string with one letter per day: <code>B</code> for
blue, <code>G</code> for green, <code>R</code> for red.</p>
<ul>
  <li>If several plans share the lowest total, return the one that comes first alphabetically.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>prices</code> has 1 to 10<sup>5</sup> rows of three prices.</li>
  <li>Every price is between 0 and 10<sup>4</sup>.</li>
</ul>
<p><strong>Follow-up:</strong> there are about 2<sup>n</sup> valid plans, and
a hidden case has 4,000 days. What do you need to remember about the days
after today to choose today's color?</p>
`,
    },
    {
      level: 3,
      minutes: 20,
      title: 'Shop routes',
      goal: 'Count four-shop routes by their middle road',
      description: 'Ordered routes over direct roads that visit exactly one shop of each of four types.',
      statement: `
<p>A town has shops numbered from <code>0</code>. <code>types[s]</code> is
the type of shop <code>s</code>, one of <code>0</code>, <code>1</code>,
<code>2</code>, <code>3</code>. <code>roads[i] = [a, b]</code> is a two-way
road directly between two shops.</p>
<p>A route is four shops in order, where each shop is joined to the next by
a direct road and the four shops have four different types.</p>
<p>Implement <code>countShopRoutes(types, roads)</code>. Return the number of
routes. A route and the same route walked backwards count as two.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>There are 1 to 2 * 10<sup>4</sup> shops and 0 to 5 * 10<sup>4</sup> roads.</li>
  <li>No road joins a shop to itself, and no pair of shops has two roads.</li>
  <li>The answer fits in a 64-bit integer, and below 2<sup>53</sup>.</li>
</ul>
<p><strong>Follow-up:</strong> a hub with thousands of roads makes walking
every route slow. Can you count the routes through one road without listing
them?</p>
`,
    },
  ],
  hints: [
    'Level 1: turn the links into an array where target[node] is the one node it points at, or -1. Then the walk is a loop, not a search.',
    'Mark each node as you stand on it. Before every step, look at where the link goes: stop if there is no link, or if that node is already marked.',
    'Level 2: the cheapest color today depends on what the rest of the days cost, so work backwards. best[day][color] is the price today plus the cheaper of the other two colors tomorrow.',
    'Once the table is full, walk forwards. On each day pick the allowed color with the smallest best value, and on a tie take the earlier letter.',
    'Level 3: a route of four shops has one middle road. Fix that road and ask how many ways each end can be filled.',
    'For every shop, count its neighbours by type first. With middle shops of types p and q, the two ends must be the other two types, one at each side, so the count is a product of two neighbour counts, in both arrangements.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Level 1: which node is "the last before the loop"?</strong> The one whose link points at a visited node. You return it without taking that link. A node linked to itself returns itself.</li>
  <li><strong>Level 2: what if two plans cost the same?</strong> The real overview does not say. Ask. Here the alphabetically first plan wins, which decides how you break ties while rebuilding the plan.</li>
  <li><strong>Level 3: are a route and its reverse different?</strong> Yes, both count. Can a route reuse a shop? No, and it cannot anyway, because four different types means four different shops.</li>
</ul>

<h3>Level 1: a walk, not a search</h3>
<p>Every node has at most one way out, so there is nothing to explore. Store
the links in an array and follow it, marking nodes as you go.</p>
<pre><code>def followLinks(self, n, links, start):
    target = [-1] * n
    for source, destination in links:
        target[source] = destination
    visited = [False] * n
    node = start
    visited[node] = True
    while target[node] != -1 and not visited[target[node]]:
        node = target[node]
        visited[node] = True
    return node</code></pre>
<p>The walk visits each node at most once, so it is O(n) time and space.
Floyd's two pointer cycle check also finds a loop, but it does not hand you
the last node before the loop closes without a second pass, and the visited
array is simpler to get right under a clock.</p>

<h3>Level 2: fill the table backwards, read the plan forwards</h3>
<p>Picking the cheapest allowed color each day fails: a cheap shirt today can
force an expensive one tomorrow. What today's choice needs to know is the
cheapest cost of all the days after it, for each color tomorrow could be.
That is a table with three numbers per day.</p>
<pre><code>def shirtColors(self, prices):
    days = len(prices)
    best = [[0, 0, 0] for _ in range(days)]
    for day in range(days - 1, -1, -1):
        for color in range(3):
            rest = 0
            if day + 1 &lt; days:
                rest = min(best[day + 1][other] for other in range(3) if other != color)
            best[day][color] = prices[day][color] + rest
    plan = []
    previous = -1
    for day in range(days):
        allowed = [color for color in range(3) if color != previous]
        previous = min(allowed, key=lambda color: best[day][color])
        plan.append('BGR'[previous])
    return ''.join(plan)</code></pre>
<p>Filling from the last day back is what makes the tie rule easy.
<code>best[day][color]</code> already includes everything after
<code>day</code>, so on each day every allowed color with the smallest value
starts some cheapest plan, and taking the earliest letter among them gives the
alphabetically first one. If you fill the table forwards instead, you have to
rebuild the plan from the last day, and ties then resolve from the wrong
end. O(n) time, O(n) space for the table.</p>

<h3>Level 3: count by the middle road</h3>
<p>Walking every route is four nested loops over neighbours. A shop with
thousands of roads makes that slow. A route <code>a, b, c, d</code> has one
middle road <code>b-c</code>, so count per road instead.</p>
<pre><code>def countShopRoutes(self, types, roads):
    near = [[0, 0, 0, 0] for _ in types]
    for a, b in roads:
        near[a][types[b]] += 1
        near[b][types[a]] += 1
    routes = 0
    for a, b in roads:
        if types[a] == types[b]:
            continue
        first, second = [k for k in range(4) if k not in (types[a], types[b])]
        one_way = near[a][first] * near[b][second] + near[a][second] * near[b][first]
        routes += 2 * one_way
    return routes</code></pre>
<p><code>near[s][k]</code> is how many neighbours of shop <code>s</code> have
type <code>k</code>. With the middle road fixed, the two ends must take the
two types the middle does not have. Either the end next to <code>a</code> has
the first of them and the end next to <code>b</code> the second, or the other
way round. The two ends cannot be the same shop or a middle shop, because
their types differ from each other and from both middle types. Each route is
counted once for its middle road in each direction, hence the factor of 2.
O(shops + roads) time.</p>

<h3>Common traps</h3>
<ul>
  <li>Level 1: returning the node the loop comes back to instead of the node before it. On <code>0, 1, 2, 3</code> with <code>3</code> linked to <code>1</code>, the answer is 3.</li>
  <li>Level 1: forgetting to mark the start. A ring that returns to the start then runs forever.</li>
  <li>Level 2: the greedy pick. <code>[[1, 2, 50], [1, 50, 50], [50, 1, 50]]</code> punishes blue on day one.</li>
  <li>Level 2: breaking ties while filling the table instead of while reading the plan. Equal totals on a later day can still belong to different first letters.</li>
  <li>Level 3: counting each route once. The statement counts both directions.</li>
  <li>Level 3: skipping the check that the two middle shops have different types, then indexing a pair of "other" types that is really three long.</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>Return the whole loop in level 1.</strong> Record the step number at which each node was visited. The loop is every node visited at or after the step of the node the last link points at.</li>
  <li><strong>k colors instead of three.</strong> Keep the smallest and second smallest of tomorrow's row, so each color still costs O(1) to fill and the table is O(n * k).</li>
  <li><strong>Routes of five shops over five types.</strong> The middle is now a shop, not a road, and the count needs paths of two roads on each side. Ask before generalising: the trick depends on the route being short.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () => import('./openai-new-grad-oa.tests.json').then((module) => module.default as TestCase[]),
}
