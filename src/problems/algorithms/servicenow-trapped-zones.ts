import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './servicenow-trapped-zones.leetcode.json'
import referenceJavaScript from './servicenow-trapped-zones.reference.js?raw'
import referencePython from './servicenow-trapped-zones.reference.py?raw'
import starterJavaScript from './servicenow-trapped-zones.starter.js?raw'
import starterPython from './servicenow-trapped-zones.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Cities are joined by one-way roads. Group the cities that can all reach
one another, then answer the interviewer's follow-up about those groups.</p>
<p>Implement the following methods in the provided <code>Solution</code> class
(top-level functions in JavaScript). Each level adds one method. Level 1 is
the first part of the reported question and level 2 is its follow-up.</p>
`

const source = `
<p><a href="https://www.fastprep.io/problems/service-now-find-trapped-zones" target="_blank" rel="noreferrer">FastPrep</a>
lists Find Trapped Zones as a ServiceNow phone screen question (one report,
last seen November 2026). In that first round for a Software Engineer (IC2)
role, a level above new grad, the candidate got cities linked by one-way
roads. The first part asked for every group of cities that can all reach one
another. The follow-up asked which of those groups can be entered from outside
but never left.</p>
<p>Level 1 is the first part and level 2 is the follow-up, with FastPrep's
rules: cities sorted inside a zone, zones ordered by their smallest city, and
at most 2,000 cities and 4,000 roads. FastPrep rates it Hard, because the
first part is strongly connected components.</p>
`

export const servicenowTrappedZones: Problem = {
  slug: 'servicenow-trapped-zones',
  title: 'Find Trapped Zones',
  difficulty: 'Advanced',
  budgetMinutes: 45,
  companies: ['servicenow'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Graphs', 'DFS', 'Strongly connected components'],
  oopFocus: [
    'Label every city with its zone first, then answer questions about zones from the labels',
    'Two cities share a zone only when each reaches the other, so one-way roads cannot be merged like two-way ones',
    'Look at a road only when its two ends sit in different zones',
  ],
  summary:
    'Group cities on one-way roads into zones where every city reaches every other, then return the zones you can drive into but never leave.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 30,
      title: 'Every zone',
      goal: 'Strongly connected components',
      description: 'Group the cities that can all reach one another.',
      statement: `
<p>There are <code>n</code> cities, numbered <code>0</code> to
<code>n - 1</code>. Each <code>connections[i] = [a, b]</code> is a one-way
road from city <code>a</code> to city <code>b</code>. It cannot be driven
from <code>b</code> back to <code>a</code>.</p>
<p>A <strong>zone</strong> is a group of cities, as large as possible, in
which every city can reach every other city of the group by following roads.
Every city belongs to exactly one zone. A city that cannot leave and come
back is a zone on its own.</p>
<p>Implement <code>findZones(n, connections)</code>. Return every zone. List
the cities of each zone in increasing order, and order the zones by their
smallest city.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= n &lt;= 2000</code></li>
  <li><code>0 &lt;= connections.length &lt;= 4000</code></li>
  <li><code>connections[i].length == 2</code></li>
  <li><code>0 &lt;= a, b &lt;= n - 1</code> and <code>a != b</code></li>
  <li>No road appears twice.</li>
</ul>
<p><strong>Follow-up:</strong> checking every pair of cities works for small
maps. Hidden cases have 2,000 cities. Can you find every zone in
O(n + connections.length) time?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Trapped zones',
      goal: 'Roads between zones',
      description: 'The follow-up: the zones you can enter but never leave.',
      statement: `
<p>Same cities and roads. A zone is <strong>trapped</strong> when both of
these are true:</p>
<ul>
  <li>at least one road enters it from a city in a different zone, and</li>
  <li>no road leaves it to a city in a different zone.</li>
</ul>
<p>Once you drive into a trapped zone, you can still move between all of its
cities, but you can never leave it.</p>
<p>Implement <code>findTrappedZones(n, connections)</code>. Return every
trapped zone, ordered the same way as level 1: cities in increasing order
inside a zone, and zones by their smallest city. If no zone is trapped,
return an empty list.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>Same limits as level 1: up to 2,000 cities and 4,000 roads.</li>
</ul>
<p><strong>Follow-up:</strong> shrink every zone to a single node and keep
one edge per road between zones. Why can that map never contain a loop, and
where do the trapped zones sit in it?</p>
`,
    },
  ],
  hints: [
    'Level 1: two cities share a zone when each can reach the other. One search per city answers that for every pair, which is a fine first version, but it costs n times the size of the map.',
    'Kosaraju: run a depth-first search over all cities and record each city when its search finishes. Then reverse every road and search again, starting from the city that finished last. Each search on the reversed roads covers exactly one zone.',
    'Tarjan does it in one pass: give each city a discovery index and a low value, the smallest index it can reach through its subtree and roads back into the current stack. A city whose low value equals its own index starts a zone.',
    'Level 2: once every city has a zone label, only the roads whose two ends have different labels matter. Mark the zone at the start of such a road as having a way out, and the zone at its end as entered.',
    'A trapped zone is entered and has no way out. A zone that no road enters, an isolated city say, is not trapped, even though it has no way out either.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Are roads one-way?</strong> Yes. Union-find would treat them as two-way and merge cities that only connect in one direction.</li>
  <li><strong>Is a lone city a zone?</strong> Yes, every city belongs to exactly one zone.</li>
  <li><strong>What order?</strong> Cities ascending inside a zone, zones by their smallest city.</li>
  <li><strong>How big?</strong> 2,000 cities and 4,000 roads, so one search per city (about 2,000 &times; 6,000 steps) is borderline. Say it, then go linear.</li>
</ul>

<h3>Level 1: Kosaraju's two passes</h3>
<pre><code>def zoneOf(self, n, connections):
    out = [[] for _ in range(n)]
    back = [[] for _ in range(n)]
    for a, b in connections:
        out[a].append(b)
        back[b].append(a)
    seen, finished = [False] * n, []
    def visit(city):                    # pass 1: finish order
        seen[city] = True
        for nxt in out[city]:
            if not seen[nxt]:
                visit(nxt)
        finished.append(city)
    for city in range(n):
        if not seen[city]:
            visit(city)
    zone, label = [-1] * n, 0
    for start in reversed(finished):   # pass 2: reversed roads
        if zone[start] != -1:
            continue
        zone[start], stack = label, [start]
        while stack:
            city = stack.pop()
            for prev in back[city]:
                if zone[prev] == -1:
                    zone[prev] = label
                    stack.append(prev)
        label += 1
    return zone</code></pre>
<p>The city that finishes last in pass 1 sits in a zone that no other zone
can reach. Searching backwards from it can only meet cities that reach it,
and the only ones still unlabelled are in its own zone. Peel that zone off
and repeat. Group the labels by city, in increasing city order, and the
zones come out sorted with no extra sort. The reference uses an explicit
stack in pass 1 as well. Recursion is fine here, since this site runs deep
recursion, but plain CPython stops at 1,000 frames, and a 2,000 city chain
goes deeper than that.</p>
<p>Tarjan's algorithm finds the same zones in one pass with discovery
indices and low values. Either is a fine answer. Kosaraju is easier to get
right under pressure.</p>

<h3>Level 2: look only at roads between zones</h3>
<pre><code>def findTrappedZones(self, n, connections):
    zone = self.zoneOf(n, connections)
    entered, left = set(), set()
    for a, b in connections:
        if zone[a] != zone[b]:
            left.add(zone[a])
            entered.add(zone[b])
    return self.groups(n, zone, entered - left)</code></pre>
<p>A road inside a zone is neither a way in nor a way out. A road between two
zones is a way out of one and a way into the other. Trapped means entered and
not left. A city with no roads at all is never entered, so it is not trapped,
which is the case most first attempts get wrong.</p>

<h3>Complexity</h3>
<ul>
  <li>Both levels: O(n + connections.length) time and space.</li>
  <li>The pairwise version: O(n &times; (n + connections.length)).</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Union-find or an undirected search: merges a one-way pair into one zone.</li>
  <li>Calling every zone with no road out trapped, including ones nothing enters.</li>
  <li>Counting a road between two cities of the same zone as a way out.</li>
  <li>Starting pass 2 from the first city to finish instead of the last.</li>
  <li>Forgetting the ordering rule: sort inside each zone and order zones by smallest city.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>The zone graph</strong>: one node per zone. It has no loops, since a loop between zones would make them one zone. Trapped zones are its sinks that have at least one edge in.</li>
  <li><strong>Fewest roads to add so every city reaches every other</strong>: the larger of the number of zone sources and zone sinks, or 0 when there is one zone.</li>
  <li><strong>Find Eventual Safe States</strong> (LeetCode 802): which cities can never end up stuck in a loop.</li>
  <li><strong>Critical roads</strong> (LeetCode 1192): the undirected cousin, bridges, with the same low value idea as Tarjan.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./servicenow-trapped-zones.tests.json').then((module) => module.default as TestCase[]),
}
