import type { Problem, TestCase } from '../types'
import referencePython from './elevator-system.reference.py?raw'
import runnerPython from './elevator-system.runner.py?raw'
import starterPython from './elevator-system.starter.py?raw'

const description = `
<p>Design a bank of elevators serving one building. The system dispatches hallway calls to cabins, and each cabin drives itself towards the stops it owes.</p>

<p>Implement the <code>ElevatorSystem</code> class:</p>
<pre><code>ElevatorSystem(elevators: int, floors: int)
def request_external(self, floor: int, direction: str) -> int
def request_internal(self, elevator_id: int, floor: int) -> None
def set_service(self, elevator_id: int, in_service: bool) -> None
def step(self) -> list[str]
def status(self) -> str</code></pre>
<ul>
  <li><code>ElevatorSystem(elevators, floors)</code> builds that many cabins, numbered from <code>0</code>, all parked on floor 1, idle and in service. Floors run from <code>1</code> to <code>floors</code>. The constructor validates nothing.</li>
  <li><code>request_external(floor, direction)</code> is a hallway button. It returns the id of the cabin that took the call, or <code>-1</code> when no cabin is in service, in which case the call is dropped.</li>
  <li><code>request_internal(elevator_id, floor)</code> is a button pressed inside one cabin. The stop stays with that cabin and is never dispatched elsewhere. The call is ignored when the cabin is out of service.</li>
  <li><code>set_service(elevator_id, in_service)</code> takes a cabin out of service or puts it back.</li>
  <li><code>step()</code> runs one tick and returns the events it produced, or <code>[]</code> when nothing happened.</li>
  <li><code>status()</code> returns one segment per cabin joined with <code> | </code>, each shaped <code>'E0 3 up 5,7'</code>, with stops sorted ascending and <code>'-'</code> in place of the stops when there are none.</li>
</ul>
<p>The <code>Elevator</code> class in the starter is yours to shape. The tests call only the <code>ElevatorSystem</code> methods above.</p>

<h3>Cabin state</h3>
<p>A cabin owns its floor, its direction, and the set of floors it still owes a stop. Direction is <code>'up'</code>, <code>'down'</code> or <code>'idle'</code>. After any change to the stops, the direction is recomputed by this rule and no other:</p>
<ul>
  <li>Still <code>'up'</code> when a stop is above the current floor. Still <code>'down'</code> when a stop is below it.</li>
  <li>Otherwise take the direction of whatever stops remain, checking above before below.</li>
  <li>With nothing above and nothing below, <code>'idle'</code>. A stop on the floor the cabin already occupies leaves it idle until the door opens.</li>
</ul>

<h3>One tick</h3>
<p><code>step()</code> walks the cabins in id order, gives each one exactly one action, and returns the events in that same order. A cabin out of service does nothing at all.</p>
<ol>
  <li>The current floor is a stop: drop that stop, recompute the direction, and report <code>'E0 open 3'</code>. The cabin does not move this tick.</li>
  <li>Otherwise, with stops outstanding: recompute the direction, move one floor, and report <code>'E0 move 4 up'</code> naming the floor it arrived at.</li>
  <li>Otherwise: go idle and report nothing.</li>
</ol>

<h3>Dispatch</h3>
<p><code>request_external</code> scores every in service cabin and gives the call to the best one. For a cabin on floor <code>c</code>, with <code>d = abs(floor - c)</code>:</p>
<ul>
  <li>Idle: the score is <code>d</code>.</li>
  <li>Going up, the call is up, and the called floor is at or above <code>c</code>: the score is <code>d</code>.</li>
  <li>Going down, the call is down, and the called floor is at or below <code>c</code>: the score is <code>d</code>.</li>
  <li>Anything else: the score is <code>d + floors</code>, since the cabin has to finish its sweep first.</li>
</ul>
<p>The lowest score wins, and a tie goes to the lowest id.</p>

<h3>Service</h3>
<ul>
  <li>Taking a cabin out empties its stops and hands each of them, in ascending floor order, to the in service cabin at the smallest absolute distance, breaking ties by lowest id.</li>
  <li>With no cabin left in service, those stops are lost.</li>
  <li>Putting a cabin back returns it idle with no stops.</li>
  <li>While a cabin is out, its direction reads <code>'oos'</code> in the status line.</li>
</ul>

<h3>Output format</h3>
<pre><code>status segment -> f'E{id} {floor} {direction} {stops}'
                  stops is '-' when there are none
status         -> segments joined by ' | '
open event     -> f'E{id} open {floor}'
move event     -> f'E{id} move {floor} {direction}'</code></pre>

<h3>Constraints</h3>
<ul>
  <li>Every number here is an <code>int</code>. There are no floats in this problem.</li>
  <li>Elevator ids passed in are always valid.</li>
  <li>Both request methods raise <code>ValueError('bad floor: 6')</code> for a floor outside <code>1..floors</code>.</li>
  <li><code>request_external</code> also raises <code>ValueError('bad direction: sideways')</code> for anything other than <code>'up'</code> or <code>'down'</code>.</li>
</ul>
`

export const elevatorSystem: Problem = {
  slug: 'elevator-system',
  title: 'Elevator Bank',
  difficulty: 'Hard',
  budgetMinutes: 60,
  category: 'classic',
  group: 'state',
  topics: ['Simulation', 'State machine', 'Dispatch'],
  oopFocus: [
    'Give the cabin its own state machine instead of driving it from outside',
    'Keep dispatch policy separate from movement',
    'Recompute derived state in one place, never at every call site',
  ],
  summary:
    'A multi-cabin elevator bank with a scored dispatcher, a sweeping cabin, and stops that get reassigned when a cabin goes out of service.',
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

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Starvation.</strong> Pure SCAN can leave a call waiting while a cabin sweeps forever. Aging or a deadline term in the score fixes it and costs throughput.</li>
  <li><strong>Capacity.</strong> Once cabins hold people, a full cabin must skip a hall call, and the score needs a load term.</li>
  <li><strong>Express zones.</strong> Restricting cabins to floor ranges is a filter in the candidate list, not a change to the cabin.</li>
  <li><strong>Better dispatch.</strong> Estimated time to arrival beats distance. Ask what it costs to compute for every cabin on every call.</li>
  <li><strong>Peak patterns.</strong> Morning up peak and evening down peak are different policies, which is Strategy over the dispatcher.</li>
</ul>
`,
  classMap: {
    nodes: [
      {
        name: 'ElevatorSystem',
        owns: [
          'the cabins',
          'how many floors the building has'
        ],
        answers: [
          'which cabin should take this call',
          'is that floor even real'
        ]
      },
      {
        name: 'Elevator',
        owns: [
          'its floor and direction',
          'the set of stops it owes',
          'whether it is in service'
        ],
        answers: [
          'where do I go next',
          'what happens on this tick'
        ]
      }
    ],
    edges: [
      {
        from: 'ElevatorSystem',
        to: 'Elevator',
        label: 'owns n'
      }
    ],
    flows: {
      request_external: [
        'ElevatorSystem',
        'Elevator'
      ],
      request_internal: [
        'ElevatorSystem',
        'Elevator'
      ],
      step: [
        'ElevatorSystem',
        'Elevator'
      ],
      set_service: [
        'ElevatorSystem',
        'Elevator'
      ]
    }
  },
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./elevator-system.tests.json').then((module) => module.default as TestCase[]),
}
