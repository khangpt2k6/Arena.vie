import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './stripe-load-balancer.leetcode.json'
import referenceJavaScript from './stripe-load-balancer.reference.js?raw'
import referencePython from './stripe-load-balancer.reference.py?raw'
import starterJavaScript from './stripe-load-balancer.starter.js?raw'
import starterPython from './stripe-load-balancer.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A router spreads client connections over <code>numTargets</code> backend
servers (<strong>targets</strong>), numbered <code>0</code> to
<code>numTargets - 1</code>. You are given a log of requests, one string
each.</p>
<p>Implement <code>routeConnections(numTargets, maxPerTarget, requests)</code>.
Process <code>requests</code> in order and return the lines the router writes,
in the order it writes them.</p>
<ul>
  <li><code>"CONNECT,&lt;connId&gt;"</code> opens a connection. The router writes one line: <code>"&lt;connId&gt;,&lt;target&gt;"</code>, the target it chose.</li>
  <li>Targets are chosen <strong>round robin</strong>. The router keeps a cursor, starting at target 0. A new connection goes to the target at the cursor, and the cursor then moves to the next target after it, wrapping from the last target back to 0.</li>
  <li>A <code>CONNECT</code> for a connection that is already open is a <strong>duplicate</strong>. The router writes its line again with the target it already has, and changes nothing: the cursor stays where it is.</li>
  <li>A <code>connId</code> is 1 to 20 letters, digits, dashes or underscores, compared exactly.</li>
</ul>
<p><code>maxPerTarget</code> is the number of open connections one target can
hold. It matters from level 3 on. Levels 1 and 2 never reach it. Each level
adds a rule or a request type. The signature never changes.</p>
`

const source = `
<p>Two Stripe Software Engineer Intern candidates on the Glassdoor intern
interview list report it. A US intern's one hour online assessment in
November 2025 (review RVW101291365,
<a href="https://www.glassdoor.com/Interview/Stripe-Software-Engineer-Intern-Interview-Questions-EI_IE671932.0,6_KO7,31_IP3.htm" target="_blank" rel="noreferrer">page 3</a>)
was a system built up from a list of requirements rather than a LeetCode
problem, on server load balancing, and the candidate ran out of time on the
last part. A Bucharest intern's technical screen in October 2025
(RVW100989456,
<a href="https://www.glassdoor.com/Interview/Stripe-Software-Engineer-Intern-Interview-Questions-EI_IE671932.0,6_KO7,31_IP4.htm" target="_blank" rel="noreferrer">page 4</a>)
was a server load balancing question too.</p>
<p>The parts come from a December 2025 Software Engineer online assessment on
PracHub,
<a href="https://prachub.com/interview-experiences/stripe-software-engineer-interview-experience-a-five-part-oa-simulating-a-connection-load-balancer" target="_blank" rel="noreferrer">a five part OA simulating a connection load balancer</a>:
five parts in 60 minutes. Part 1 assigns a target on CONNECT, part 2 answers
a repeated CONNECT with the existing target and changes nothing, part 3 adds
DISCONNECT, part 4 caps the connections per target and skips full targets,
and part 5 shuts a target down, evicting its connections in order. Levels 1
and 2 here are its parts 1 to 3.</p>
<p>That report leaves the assignment policy open (round robin or in order)
and says a connection with every target full was dropped without an error.
The exact cursor rule, the REJECTED line for a full pool, and moving evicted
connections to other targets with the same rule are this version's choices.
The last one follows another Stripe Software Engineer report (Glassdoor
RVW100289417, a 60 minute HackerRank round in five parts), where the evicted
connections were placed again with the normal balancing logic.</p>
`

export const stripeLoadBalancer: Problem = {
  slug: 'stripe-load-balancer',
  title: 'Connection Load Balancer',
  difficulty: 'Medium',
  budgetMinutes: 50,
  companies: ['stripe'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Simulation', 'Hash table', 'Ordered map', 'Parsing'],
  oopFocus: [
    'Keep two indexes in step: connection to target, and target to its connections in join order',
    'Write the placement rule once and call it from CONNECT and from SHUTDOWN',
    'Change state only when a request really changes something',
  ],
  summary:
    "Stripe's five part load balancer OA: route CONNECT requests round robin, then handle duplicates, DISCONNECT, a per-target cap and SHUTDOWN that moves a target's connections elsewhere.",
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Round robin and duplicates',
      goal: 'Track every open connection and the cursor',
      description: 'Only CONNECT requests, some of them duplicates.',
      statement: `
<p>Every request is a <code>CONNECT</code>. Route new connections round robin,
and answer duplicates with the target they already have.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= numTargets &lt;= 100</code></li>
  <li><code>0 &lt;= requests.length &lt;= 2 * 10<sup>4</sup></code></li>
  <li><code>maxPerTarget</code> is larger than the number of requests, so it never matters here.</li>
</ul>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'Disconnect',
      goal: 'Remove a connection from both indexes',
      description: 'Connections can now close.',
      statement: `
<p>Requests can now also be <code>"DISCONNECT,&lt;connId&gt;"</code>. All
level 1 rules still apply.</p>
<ul>
  <li>It closes the connection and frees its place on its target. The router writes nothing.</li>
  <li>A <code>DISCONNECT</code> for a connection that is not open is ignored.</li>
  <li>The cursor does not move.</li>
  <li>After a disconnect, a <code>CONNECT</code> with the same id is a new connection, routed by the cursor.</li>
</ul>
<!-- examples -->
`,
    },
    {
      level: 3,
      minutes: 10,
      title: 'A cap per target',
      goal: 'Skip full targets, and reject when every target is full',
      description: 'Each target can hold at most maxPerTarget connections.',
      statement: `
<p>A target holding <code>maxPerTarget</code> open connections is
<strong>full</strong>.</p>
<ul>
  <li>A new connection goes to the first target that is not full, searching from the cursor onward and wrapping around. The cursor then moves to the target after the one chosen.</li>
  <li>If every target is full, the router writes <code>"&lt;connId&gt;,REJECTED"</code>. The connection is not opened and the cursor does not move.</li>
  <li>A duplicate <code>CONNECT</code> is still answered with its target, even when every target is full.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= maxPerTarget &lt;= 10<sup>5</sup></code></li>
</ul>
`,
    },
    {
      level: 4,
      minutes: 15,
      title: 'Shut a target down',
      goal: 'Evict in join order and place each connection again with the same rule',
      description: 'A target can be taken out of rotation for good.',
      statement: `
<p>Requests can now also be <code>"SHUTDOWN,&lt;target&gt;"</code>, with a
valid target number.</p>
<ul>
  <li>The target goes down and stays down. A down target is never chosen again.</li>
  <li>Its open connections are evicted, in the order they joined that target, and each one is placed again exactly like a new connection: the router writes <code>"&lt;connId&gt;,&lt;target&gt;"</code> for its new target, or <code>"&lt;connId&gt;,REJECTED"</code> if no target can take it, in which case it is closed.</li>
  <li>A connection that moves joins the end of its new target's order.</li>
  <li>Shutting down a target that is already down does nothing and writes nothing.</li>
</ul>
<!-- examples -->
`,
    },
  ],
  hints: [
    'Split each request on its first comma into a kind and an argument. Everything else is a branch on the kind.',
    'Keep a map from connId to target. A duplicate CONNECT is just a lookup in it, and it must not touch the cursor.',
    'For DISCONNECT you also need each target\'s own set of connections, so you can count them and later evict them. A dict (Python) or Map (JavaScript) per target keeps insertion order and deletes in O(1).',
    'Write one place(connId) function: scan numTargets targets starting at the cursor, take the first one that is up and not full, move the cursor past it. Return the line to write.',
    'For SHUTDOWN, mark the target down first, copy its connections out in join order, clear it, then call place() for each. Marking it down first is what stops place() from putting them straight back.',
  ],
  editorial: `
<h3>State</h3>
<ul>
  <li><code>where</code>: connId to target, for every open connection.</li>
  <li><code>members[t]</code>: the open connections of target <code>t</code>, in join order. A Python <code>dict</code> or a JavaScript <code>Map</code> keeps insertion order and removes a key in <code>O(1)</code>, which a list does not.</li>
  <li><code>up[t]</code> and the <code>cursor</code>.</li>
</ul>
<p>Every request has to keep <code>where</code> and <code>members</code> in
step. Most bugs in this question are one of them updated without the
other.</p>

<h3>One placement rule</h3>
<pre><code>def place(conn):
    for step in range(num_targets):
        target = (cursor + step) % num_targets
        if up[target] and len(members[target]) &lt; max_per_target:
            members[target][conn] = True
            where[conn] = target
            cursor = (target + 1) % num_targets
            return f"{conn},{target}"
    return f"{conn},REJECTED"</code></pre>
<p>Level 1 is this with every target always up and never full. Level 3 adds
the capacity check and the fall-through to REJECTED. Level 4 adds
<code>up</code>. Written this way, each level is one more condition in the
same loop rather than a new code path.</p>

<h3>The requests</h3>
<ul>
  <li><strong>CONNECT</strong>: if the id is in <code>where</code>, write its target again and stop. Otherwise <code>place</code> it.</li>
  <li><strong>DISCONNECT</strong>: pop it from <code>where</code> and delete it from its target. Ignore an unknown id.</li>
  <li><strong>SHUTDOWN</strong>: return if already down. Mark it down, take <code>list(members[t])</code>, clear the target, and for each evicted id remove it from <code>where</code> and call <code>place</code>.</li>
</ul>
<p>Each request costs <code>O(numTargets)</code> at worst, for the scan, plus
<code>O(k)</code> for a shutdown that moves <code>k</code> connections.</p>

<h3>Common traps</h3>
<ul>
  <li>Moving the cursor on a duplicate or a rejection.</li>
  <li>Placing evicted connections before marking the target down, so they land back on it.</li>
  <li>Counting a target's load with a scan over every connection. It works, and turns 20,000 requests quadratic.</li>
  <li>Keeping a target's connections in a set. Removal is fast, but a set has no join order, and SHUTDOWN needs it.</li>
  <li>Keeping a rejected id in <code>where</code>, so its next CONNECT is treated as a duplicate.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Least connections instead of round robin.</strong> Keep a heap or a sorted set of <code>(load, target)</code> and update it on every change.</li>
  <li><strong>Bring a target back up.</strong> Mark it up; whether existing connections move back is a policy question to ask.</li>
  <li><strong>Sticky sessions.</strong> Route every connection of the same user to the same target while it has room, which is a second map from user to target.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./stripe-load-balancer.tests.json').then((module) => module.default as TestCase[]),
}
