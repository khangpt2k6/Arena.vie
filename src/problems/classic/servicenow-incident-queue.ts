import type { Problem } from '../types'
import { testsFrom } from '../tests'
import referencePython from './servicenow-incident-queue.reference.py?raw'
import runnerPython from './servicenow-incident-queue.runner.py?raw'
import starterPython from './servicenow-incident-queue.starter.py?raw'

const description = `
<h3>Your task</h3>
<p>Build <code>IncidentDesk</code> for an IT help desk. Route each ticket to a team, assign the least busy agent on that team, and show their queue. The follow-up adds deadlines.</p>
<h3>Terms and ordering</h3>
<ul>
<li>An incident is a ticket. Its category chooses its team; its agent is the person assigned to it. It stays open until resolved.</li>
<li>Priorities are 1 to 4, with 1 most urgent. The integer at is its opening time and is non-negative. Opening times may arrive in any order.</li>
<li>Queue order is priority ascending, then opening time ascending, then incident id in string order.</li>
<li>Names and ids are non-empty tokens. Agent names are unique. Resolve and assignee always name an existing incident; queue always names an existing agent.</li>
</ul>
<h3>Two common checks</h3>
<ul>
<li>Reject a reused incident id and a priority outside 1 to 4. The tests do not combine both errors in one call.</li>
<li>Focus on routes, agents, ticket state, and load balancing. No database, background worker, or production incident platform is required.</li>
</ul>
<pre><code>class IncidentDesk:
    def __init__(self)
    def add_route(self, category, team) -&gt; None
    def add_agent(self, agent, team) -&gt; bool
    def open(self, incident_id, category, priority, at) -&gt; str | None
    def resolve(self, incident_id) -&gt; bool
    def assignee(self, incident_id) -&gt; str | None
    def queue(self, agent) -&gt; list[str]
    def unassigned(self) -&gt; list[str]</code></pre>
<p>Part 1 is the main exercise. Part 2 is one follow-up using the same objects. Explain which class owns each piece of state as you code.</p>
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
<h3>Your task</h3>
<p>Start with no routes, agents, or incidents. Route new tickets and assign them within their team.</p>
<h3>Configuration</h3>
<ul>
<li><code>add_route(category, team)</code>: set or replace the category's route and return <code>None</code>. Existing tickets keep their original team.</li>
<li><code>add_agent(agent, team)</code>: register the new agent and return <code>True</code>. They take every currently open, unassigned ticket on their team. Tickets already assigned stay where they are.</li>
</ul>
<h3>Ticket methods</h3>
<ul>
<li><code>open(incident_id, category, priority, at)</code>: create the ticket and return its agent's name, or <code>None</code> when waiting. Reused ids raise <code>ValueError('incident already exists')</code>; invalid priority raises <code>ValueError('priority must be 1 to 4')</code>. Either rejection changes nothing.</li>
<li>Use the configured team, or <code>'triage'</code> when the category has no route. Choose the team's agent with fewest open tickets, breaking ties by name. A team with no agents keeps its ticket waiting; it does not borrow an agent from triage.</li>
<li><code>resolve(incident_id)</code>: close an open ticket and return <code>True</code>. Already resolved returns <code>False</code>. Waiting tickets may also be resolved. Resolved tickets no longer contribute to agent load.</li>
<li><code>assignee(incident_id)</code>: return the agent name or <code>None</code> if it was never assigned. Resolving keeps the recorded assignee.</li>
</ul>
<h3>Lists</h3>
<ul>
<li><code>queue(agent)</code>: return that agent's open ticket ids in queue order.</li>
<li><code>unassigned()</code>: return open ticket ids with no agent in the same order. Both methods return <code>[]</code> when empty.</li>
</ul>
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
<h3>Your task</h3>
<p>Follow-up: report open tickets whose service deadline has been reached. Add <code>overdue(at)</code>.</p>
<h3>Deadlines</h3>
<ul>
<li>Deadline equals opening time plus the allowance for the ticket's priority: priority 1 gets 4 ticks, 2 gets 8, 3 gets 24, and 4 gets 72.</li>
<li>Return open ticket ids with <code>deadline &lt;= at</code>, ordered by deadline then id. Return <code>[]</code> if there are none.</li>
<li>Include unassigned tickets. Exclude resolved tickets, even if they were resolved late. A ticket opened at 10 with priority 2 becomes overdue at 18.</li>
<li>All Part 1 methods keep working. This method reports lateness only; it does not escalate tickets or change priorities.</li>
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

<h3>Optional discussion after the exercise</h3>
<p>These are conversation topics only; no extra implementation is required.</p>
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
  loadTests: testsFrom('servicenow-incident-queue'),
}
