import type { Problem, TestCase } from '../types'
import referencePython from './servicenow-incident-queue.reference.py?raw'
import runnerPython from './servicenow-incident-queue.runner.py?raw'
import starterPython from './servicenow-incident-queue.starter.py?raw'

const description = `
<h3>The idea</h3>
<p>You build the help desk behind an IT ticketing product. Someone reports a
problem, an <strong>incident</strong>. The desk decides which <strong>team</strong>
owns it from its category, then hands it to the <strong>agent</strong> on that
team with the least work. The person who reports it never knows the team, so
the routing is the desk's job.</p>

<p>This problem has two parts, like the real interview. Part 1 is routing and
assignment. Part 2 is the follow-up the interviewer asks next, and it opens once
Part 1 passes.</p>

<pre><code>class IncidentDesk:
    def __init__(self)
    def add_route(self, category, team) -&gt; None
    def add_agent(self, agent, team) -&gt; bool
    def open(self, incident_id, category, priority, at) -&gt; str | None
    def resolve(self, incident_id) -&gt; bool
    def assignee(self, incident_id) -&gt; str | None
    def queue(self, agent) -&gt; list[str]
    def unassigned(self) -&gt; list[str]</code></pre>

<h3>Words</h3>
<ul>
  <li>Categories, teams, agents and incident ids are non-empty strings with no spaces, compared exactly.</li>
  <li>Priority is a whole number. <code>1</code> is the most urgent, <code>4</code> the least.</li>
  <li><code>at</code> is the tick the incident was opened, a whole number, 0 or more. Ticks can come in any order.</li>
  <li>An incident is <strong>open</strong> until it is resolved.</li>
  <li><strong>Most urgent first</strong> means: lower priority number first, then the smaller <code>at</code>, then the smaller incident id (plain string order).</li>
</ul>

<h3>Rules for every part</h3>
<ul>
  <li>The tests check every return value and the exact message of every <code>ValueError</code>.</li>
</ul>
`

export const servicenowIncidentQueue: Problem = {
  slug: 'servicenow-incident-queue',
  title: 'Incident Queue',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['servicenow'],
  category: 'classic',
  group: 'modelling',
  topics: ['Modelling', 'Routing', 'Load balancing', 'Deadlines'],
  oopFocus: [
    'Give each noun one owner: routes, agents and incidents',
    'Count load from the data instead of keeping a second counter',
    'Keep one sort key so every list agrees on what urgent means',
  ],
  summary:
    'Route each incident to the team that owns its category and hand it to the least busy agent. Then track which incidents broke their deadline.',
  description,
  source: `
<p>ServiceNow sells exactly this product. A Staff Software Engineer loop
(<a href="https://leetcode.com/discuss/interview-experience/7564575/" target="_blank" rel="noreferrer">LeetCode Discuss</a>,
February 2026) asked for an incident management system: create and update
incidents, the tables, and how an incident reaches the right team when the
reporter does not know the team. That report is a high level design round.
This problem is the intern sized version: the same routing, written as
classes and coded live.</p>
<p>The shape matches what ServiceNow's 2026 intern rounds look like: a low
level design question in place of LeetCode (Santa Clara, March 2026; Seattle,
August 2026), with the interviewers asking about each choice as you write it.
Talk through why each class owns what it owns.</p>
`,
  levels: [
    {
      level: 1,
      minutes: 25,
      title: 'Route and assign',
      goal: 'Routes, agents, assignment and queues',
      description: 'Send each incident to the right team and the least busy agent on it.',
      statement: `
<h3>Part 1: route and assign</h3>
<p>Build the desk. It starts with no routes, no agents and no incidents.</p>

<h3>add_route(category, team)</h3>
<p>From now on, incidents of <code>category</code> go to <code>team</code>.
Adding a route for a category that already has one replaces it. Incidents
already opened keep the team they got.</p>

<h3>add_agent(agent, team)</h3>
<p>Put <code>agent</code> on <code>team</code> and return <code>True</code>.</p>
<ul>
  <li>If an agent with that name already exists, on any team, return <code>False</code> and change nothing.</li>
  <li>A new agent takes <strong>every</strong> open incident of their team that has no agent yet.</li>
</ul>

<h3>open(incident_id, category, priority, at)</h3>
<p>Open a new incident and return the agent who gets it, or <code>None</code>.</p>
<p>Check these in order and raise the first one that applies:</p>
<ul>
  <li>The id is already used, open or resolved: <code>ValueError('incident already exists')</code>.</li>
  <li><code>priority</code> is not 1, 2, 3 or 4: <code>ValueError('priority must be 1 to 4')</code>.</li>
</ul>
<p>Then route it:</p>
<ul>
  <li>The team is the one routed for <code>category</code>. A category with no route goes to the team named <code>'triage'</code>.</li>
  <li>The agent is the one on that team with the fewest open incidents. A tie goes to the smaller name.</li>
  <li>If the team has no agents, the incident waits with no agent and <code>open</code> returns <code>None</code>. It does not go to another team.</li>
</ul>

<h3>resolve(incident_id)</h3>
<p>Close the incident. Return <code>True</code> if it was open, <code>False</code>
if it was already resolved. An unknown id raises <code>ValueError('unknown incident')</code>.
A waiting incident can be resolved too.</p>

<h3>assignee(incident_id)</h3>
<p>The agent who has the incident, or <code>None</code> if it never got one.
Resolving does not clear it. An unknown id raises <code>ValueError('unknown incident')</code>.</p>

<h3>queue(agent)</h3>
<p>The ids of the agent's open incidents, most urgent first. <code>[]</code> if
none. An unknown agent raises <code>ValueError('unknown agent')</code>.</p>

<h3>unassigned()</h3>
<p>The ids of the open incidents with no agent, most urgent first. <code>[]</code> if none.</p>

<h3>Example</h3>
<pre><code>desk = IncidentDesk()
desk.add_route('network', 'netops')
desk.add_agent('ann', 'netops')     # True
desk.add_agent('bob', 'netops')     # True
desk.open('i1', 'network', 2, 0)    # 'ann', both have 0, ann is smaller
desk.open('i2', 'network', 1, 1)    # 'bob', ann has 1 open
desk.open('i3', 'printer', 2, 2)    # None, no route, triage has nobody
desk.unassigned()                   # ['i3']
desk.resolve('i1')                  # True
desk.open('i4', 'network', 3, 4)    # 'ann', ann is back to 0
desk.queue('ann')                   # ['i4']
desk.add_agent('dan', 'triage')     # True, and dan takes i3
desk.assignee('i3')                 # 'dan'</code></pre>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'SLA deadlines',
      goal: 'Find the incidents past their deadline',
      description: 'The follow-up: every priority gets a deadline, and the desk reports the late ones.',
      statement: `
<h3>Part 2: SLA deadlines</h3>
<p>The interviewer's follow-up: "Customers pay for a service level. An urgent
incident has to be fixed fast. Show me which incidents are late."</p>

<h3>The deadline</h3>
<ul>
  <li>Every incident gets a deadline when it opens: <code>at</code> plus the SLA for its priority.</li>
  <li>The SLA in ticks is: priority 1 is <code>4</code>, priority 2 is <code>8</code>, priority 3 is <code>24</code>, priority 4 is <code>72</code>.</li>
  <li>An incident opened at tick 10 with priority 2 has deadline 18.</li>
</ul>

<h3>overdue(at)</h3>
<p>Return the ids of the incidents that are still open and whose deadline is
at or before <code>at</code>. Order them by deadline, then by id. <code>[]</code>
if none.</p>
<ul>
  <li>A resolved incident is never overdue, however late it was resolved.</li>
  <li>A waiting incident with no agent can be overdue. That is usually the worst kind.</li>
  <li>Nothing else changes. Every Part 1 method works as before.</li>
</ul>

<h3>Example</h3>
<pre><code>desk = IncidentDesk()
desk.add_route('network', 'netops')
desk.add_agent('ann', 'netops')
desk.open('i1', 'network', 1, 0)    # 'ann', deadline 4
desk.open('i2', 'network', 2, 1)    # 'ann', deadline 9
desk.overdue(3)                     # []
desk.overdue(4)                     # ['i1'], the deadline tick counts
desk.overdue(9)                     # ['i1', 'i2']
desk.resolve('i1')                  # True
desk.overdue(9)                     # ['i2']</code></pre>
`,
    },
  ],
  hints: [
    'Part 1: three lookups do all the work. Category to team, agent to team, and incident id to an Incident object that knows its team, priority, tick, agent and whether it is open.',
    'Do not keep a load counter per agent. Count the open incidents an agent has when you need the number. A counter has to be fixed in resolve and in add_agent, and the day one of them forgets, assignment goes wrong quietly.',
    'Pick the agent with min over (load, name). The name in the key is what breaks a tie.',
    'Write the "most urgent first" key once, as (priority, at, id), and sort both queue and unassigned with it.',
    'A new agent only takes waiting incidents of their own team. An incident routed to a team with nobody on it stays waiting, even if triage has people.',
    'Part 2: compute the deadline once, when the incident opens, and store it on the incident. Then overdue is a filter on open incidents and a sort by (deadline, id).',
  ],
  editorial: `
<h3>Part 1: three owners</h3>
<p>Every noun in the prompt has one place it lives. The desk holds
<code>category -&gt; team</code>, <code>agent -&gt; team</code> and
<code>id -&gt; Incident</code>. The Incident holds the facts about itself: team,
priority, tick, agent, open.</p>

<pre><code>def open(self, incident_id, category, priority, at):
    if incident_id in self._incidents:
        raise ValueError('incident already exists')
    if priority not in self.SLA:
        raise ValueError('priority must be 1 to 4')
    team = self._routes.get(category, self.TRIAGE)
    incident = Incident(incident_id, team, priority, at, at + self.SLA[priority])
    incident.agent = self._pick(team)
    self._incidents[incident_id] = incident
    return incident.agent</code></pre>

<ul>
  <li>The team is stored on the incident when it opens. A later route change then cannot move incidents that are already being worked on.</li>
  <li><code>_pick</code> is <code>min(members, key=(load, name))</code>, and load is counted from open incidents. No counter to keep in step.</li>
  <li><code>add_agent</code> walks the incidents and claims the waiting ones of its team. That is the only place a waiting incident gets an agent.</li>
  <li>One sort key, <code>(priority, at, id)</code>, used by both lists. Two lists that disagree about "urgent" is the bug interviewers poke at.</li>
</ul>
<p>The common slip is sending an incident to triage because its team has no
agents. The spec says only a missing route goes to triage. An empty team keeps
its incident waiting until someone joins.</p>

<h3>Part 2: store the deadline, do not recompute it</h3>
<p>The deadline is fixed the moment the incident opens, so compute it there and
keep it on the Incident. <code>overdue</code> is then a filter and a sort:</p>

<pre><code>def overdue(self, at):
    late = [i for i in self._incidents.values() if i.open and i.deadline &lt;= at]
    return [i.id for i in sorted(late, key=lambda i: (i.deadline, i.id))]</code></pre>

<ul>
  <li><code>&lt;=</code> makes the deadline tick itself late. Priority 1 opened at 0 is late at 4.</li>
  <li>A waiting incident is included. Nobody owning it is the reason it is late.</li>
</ul>

<h3>What else they might ask</h3>
<ul>
  <li><strong>Escalation.</strong> When an incident passes its deadline, raise its priority or hand it to a lead. Where does that run, if nothing runs between calls?</li>
  <li><strong>An agent leaves.</strong> Their open incidents go back to the team and are spread out again.</li>
  <li><strong>The tables.</strong> incidents(id, team, priority, opened_at, deadline, agent, state), with an index on (agent, state) for the queue and on (state, deadline) for the late list.</li>
  <li><strong>Smarter routing.</strong> Route on more than the category: the reporter's location, or keywords in the text. Keep routing behind one method so it can change alone.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./servicenow-incident-queue.tests.json').then((module) => module.default as TestCase[]),
}
