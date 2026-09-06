import type { Problem, TestCase } from '../types'
import cases from './elevator-system.tests.json'
import referencePython from './elevator-system.reference.py?raw'
import runnerPython from './elevator-system.runner.py?raw'
import starterPython from './elevator-system.starter.py?raw'

const description = `
<p>The elevator bank is the design interview people fail for the wrong reason. The dispatch rule is written out for you here, so nothing is left to taste. What is being judged is where you put the logic: a cabin that drives itself, and a system that only decides who goes.</p>

<h3>Interface to implement</h3>
<p>Every number here is an <code>int</code>. There are no floats anywhere in this problem: floors, ids, distances and scores are all whole numbers.</p>
<table>
  <tr><th>Signature</th><th>Returns</th></tr>
  <tr><td><code>ElevatorSystem(elevators: int, floors: int)</code></td><td>nothing. <code>elevators</code> is how many cabins to build, <code>floors</code> is the top floor number.</td></tr>
  <tr><td><code>request_external(floor: int, direction: str) -> int</code></td><td><code>int</code>, the id of the cabin that took the call, or <code>-1</code> when no cabin is in service. <code>direction</code> is the string <code>'up'</code> or <code>'down'</code>.</td></tr>
  <tr><td><code>request_internal(elevator_id: int, floor: int) -> None</code></td><td>nothing.</td></tr>
  <tr><td><code>set_service(elevator_id: int, in_service: bool) -> None</code></td><td>nothing. <code>in_service</code> is a <code>bool</code>, not <code>0</code> or <code>1</code>.</td></tr>
  <tr><td><code>step() -> list[str]</code></td><td>a <code>list</code> of event strings such as <code>'E0 open 3'</code>. Empty list when nothing happened, never <code>None</code>.</td></tr>
  <tr><td><code>status() -> str</code></td><td>one <code>str</code> for the whole bank, segments joined with <code> | </code>.</td></tr>
</table>
<p>The <code>Elevator</code> class in the starter is yours to shape. Only the <code>ElevatorSystem</code> signatures above are called by the tests.</p>

<h3>Setup</h3>
<p><code>ElevatorSystem(elevators, floors)</code> builds cabins numbered from 0, all parked on floor 1, all idle and in service. Floors run from 1 to <code>floors</code>, and elevator ids are always valid.</p>
<p>Both request methods validate their floor and raise <code>ValueError('bad floor: 6')</code> when it falls outside that range. <code>request_external</code> also raises <code>ValueError('bad direction: sideways')</code> for anything other than the strings <code>'up'</code> or <code>'down'</code>. The constructor itself validates nothing.</p>

<h3>A cabin owns three things</h3>
<p>Its floor, its direction, and the set of floors it still owes a stop. Direction is one of the strings <code>'up'</code>, <code>'down'</code> or <code>'idle'</code>. After any change to the stops, the direction is recomputed by this rule, and only this rule:</p>
<ul>
  <li>Still <code>'up'</code> if a stop is above the current floor, still <code>'down'</code> if a stop is below it.</li>
  <li>Otherwise take the direction of whatever remains, above before below.</li>
  <li>With nothing above and nothing below, <code>'idle'</code>. A stop on the floor the cabin already occupies leaves it idle until the door opens.</li>
</ul>

<h3>A tick</h3>
<p><code>step()</code> walks the cabins in id order, gives each one exactly one action, and returns the list of event strings those actions produced, in that same order. A tick where nothing happened returns an empty list.</p>
<ol>
  <li>The current floor is a stop: drop it, recompute the direction, and report the string <code>'E0 open 3'</code>. The cabin does not move this tick.</li>
  <li>Otherwise, with stops outstanding: recompute the direction, move one floor, and report the string <code>'E0 move 4 up'</code> with the floor it arrived at.</li>
  <li>Otherwise: go idle and report nothing.</li>
</ol>
<p>An out of service cabin does nothing at all.</p>

<h3>Dispatch</h3>
<p><code>request_external(floor, direction)</code> scores every in service cabin and gives the call to the best one, returning its id. With no cabin in service it returns -1 and the call is dropped. For a cabin standing on floor <code>c</code>, with <code>d = abs(floor - c)</code>:</p>
<ul>
  <li>Idle: the score is <code>d</code>.</li>
  <li>Going up, the call is up, and the floor is at or above <code>c</code>: the score is <code>d</code>.</li>
  <li>Going down, the call is down, and the floor is at or below <code>c</code>: the score is <code>d</code>.</li>
  <li>Anything else: the score is <code>d + floors</code>, because the cabin has to finish its sweep first.</li>
</ul>
<p>Lowest score wins, and a tie goes to the lowest id.</p>
<p><code>request_internal(elevator_id, floor)</code> is a button pressed inside one cabin. It returns nothing. The stop is never dispatched anywhere, and the call is ignored when that cabin is out of service.</p>

<h3>Service</h3>
<p><code>set_service(elevator_id, in_service)</code> toggles a cabin and returns nothing. Taking one out empties its stops and hands each of them, in ascending floor order, to the in service cabin with the smallest absolute distance, ties by lowest id. With nothing left in service those stops are lost. Putting a cabin back returns it idle and empty. Its direction reads <code>'oos'</code> in the status line while it is out.</p>

<h3>Status</h3>
<p><code>status()</code> joins one segment per cabin with <code> | </code>, each shaped <code>'E0 3 up 5,7'</code>, stops sorted ascending, with the literal string <code>'-'</code> in place of the stops when there are none.</p>
`

export const elevatorSystem: Problem = {
  slug: 'elevator-system',
  title: 'Elevator Bank',
  difficulty: 'Hard',
  category: 'classic',
  topics: ['Simulation', 'State machine', 'Dispatch'],
  oopFocus: [
    'Give the cabin its own state machine instead of driving it from outside',
    'Keep dispatch policy separate from movement',
    'Recompute derived state in one place, never at every call site',
  ],
  summary:
    'A multi cabin elevator bank with a scored dispatcher, a sweeping cabin, and stops that get reassigned when a cabin goes out of service.',
  description,
  levels: [],
  hints: [
    'Write the direction rule as one method on the cabin and call it after every change to the stops. Scattering it is what makes this problem go wrong.',
    'A stop set plus the recompute rule is the whole sweep. There is no queue and no sorting.',
    'Opening a door consumes the tick. A cabin that arrives and opens in the same step passes half the suite and fails the other half.',
    'The score function is four cases and no more. Write it exactly as stated rather than inventing a distance heuristic.',
    'Reassignment on out of service is a different rule from dispatch. It is nearest cabin by absolute distance, with no direction term at all.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Do we model passengers or only stops?</strong> Only stops. Say this, because passenger weight and capacity is a much larger problem.</li>
  <li><strong>Does a door cycle take time?</strong> Yes, one tick, and arriving is a separate tick from opening. This makes the timeline testable.</li>
  <li><strong>Is the dispatch rule mine to invent?</strong> Here it is given. In a real interview, propose one and state its failure mode.</li>
  <li><strong>Is a hall call different from a cabin button?</strong> Yes. A hall call is dispatched, a cabin button is not.</li>
  <li><strong>What happens to pending stops when a cabin goes out of service?</strong> They are reassigned, and by a different rule than dispatch.</li>
  <li><strong>Are cabins stepped in a defined order?</strong> Yes, by id, so the event list is deterministic.</li>
</ul>

<h3>What kind of problem is this</h3>
<ul>
  <li>A simulation with a per entity <strong>state machine</strong> plus a central dispatcher. Those are two responsibilities and they want two classes.</li>
  <li>The elevator is the design interview people fail for the wrong reason. The scoring rule is arithmetic. What is being judged is whether the cabin drives itself.</li>
  <li>The sweep behaviour, keep going while there is work ahead, is the classic SCAN policy. Naming it shows you recognise it from disk scheduling.</li>
</ul>

<h3>Entities and who owns what</h3>
<table>
  <tr><th>Class</th><th>Owns</th><th>Answers</th></tr>
  <tr><td>Elevator</td><td>floor, direction, the stop set, service flag</td><td>which way am I going, what is my next action</td></tr>
  <tr><td>ElevatorSystem</td><td>the cabins and the floor count</td><td>who takes this call, step everyone, report status</td></tr>
</table>
<p>The system never sets a floor or a direction directly. It only adds stops and asks each cabin to step. That is why the out of service rule is a few lines: pull the stops off one cabin and hand them to others through the same add_stop the dispatcher already uses.</p>

<h3>The thinking process, in order</h3>
<ol>
  <li>Decide what a cabin has to remember. Floor, direction, and a set of owed stops is enough. Anything more is derived.</li>
  <li>Write the direction rule as one method and call it after every change to the stops. Scattering it is what makes this problem go wrong.</li>
  <li>Write step as a three way choice in a fixed order: open, move, or idle. One action per tick, no exceptions.</li>
  <li>Write the score function exactly as specified, four cases, and resist inventing a heuristic.</li>
  <li>Treat reassignment as a separate rule, because there is no call direction to compare against there.</li>
</ol>

<h3>The code that carries the idea</h3>
<pre><code>def retarget(self):
    above = any(stop &gt; self.floor for stop in self.stops)
    below = any(stop &lt; self.floor for stop in self.stops)
    if self.direction == 'up' and above:   return      # keep sweeping
    if self.direction == 'down' and below: return
    self.direction = 'up' if above else ('down' if below else 'idle')

def step(self):
    if self.floor in self.stops:            # 1. open, and that costs the tick
        self.stops.discard(self.floor)
        self.retarget()
        return 'E%d open %d' % (self.id, self.floor)
    if not self.stops:                      # 3. nothing owed
        self.direction = 'idle'
        return None
    self.retarget()                         # 2. move one floor
    self.floor += 1 if self.direction == 'up' else -1
    return 'E%d move %d %s' % (self.id, self.floor, self.direction)</code></pre>
<ul>
  <li>A stop set plus <code>retarget</code> is the whole sweep. There is no queue and no sorting anywhere.</li>
  <li>Removing the stop at the moment the door opens, not the moment the cabin arrives, is what keeps the status line honest for anyone watching.</li>
  <li>The dispatcher's score is four cases and a tie break: <code>min(available, key=lambda e: (score(e), e.id))</code>.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>step</code>: O(c * s) where c is cabins and s is the stops on each, because retarget scans the stop set. Keeping two sorted structures per cabin would make it O(log s).</li>
  <li><code>request_external</code>: O(c * s) for the same reason, dominated by the score computation.</li>
  <li><code>set_service</code>: O(s * c) since each orphaned stop is rehomed independently.</li>
  <li>Memory: O(c * s). At realistic building sizes s is under twenty, so the scan is not worth optimising away.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Recomputing the direction only when a stop is added, so a cabin sails past the top of its sweep.</li>
  <li>Treating the stop set as a queue in insertion order, which produces a lift that yo yos.</li>
  <li>Arriving and opening in the same tick, which passes half the suite and fails the other half.</li>
  <li>Dispatching an internal button press, which sends another cabin to a floor nobody called from.</li>
  <li>Leaving stops on a cabin that goes out of service, so those calls are never answered.</li>
  <li>Reusing the dispatch score for reassignment, where there is no call direction to compare against.</li>
</ul>

<h3>Follow ups the interviewer will reach for</h3>
<ul>
  <li><strong>Starvation.</strong> Pure SCAN can leave a call waiting while a cabin sweeps forever. Aging or a deadline term in the score fixes it and costs throughput.</li>
  <li><strong>Capacity.</strong> Once cabins hold people, a full cabin must skip a hall call, and the score needs a load term.</li>
  <li><strong>Express zones.</strong> Restricting cabins to floor ranges is a filter in the candidate list, not a change to the cabin.</li>
  <li><strong>Better dispatch.</strong> Estimated time to arrival beats distance. Ask what it costs to compute for every cabin on every call.</li>
  <li><strong>Peak patterns.</strong> Morning up peak and evening down peak are different policies, which is Strategy over the dispatcher.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
