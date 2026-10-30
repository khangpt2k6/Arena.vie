import type { Problem, TestCase } from '../types'
import referencePython from './elevator-system.reference.py?raw'
import runnerPython from './elevator-system.runner.py?raw'
import starterPython from './elevator-system.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>You are building a bank of elevators for one building. The system assigns hallway calls to cabins. On each tick, every cabin opens its door or moves one floor.</p>

<p>Implement the following methods in the provided <code>ElevatorSystem</code> class:</p>

<pre><code>class ElevatorSystem:
    def __init__(self, elevators, floors)
    def request_external(self, floor, direction) -&gt; int
    def request_internal(self, elevator_id, floor) -&gt; None
    def set_service(self, elevator_id, in_service) -&gt; None
    def step(self) -&gt; list[str]
    def status(self) -&gt; str</code></pre>

<p>The starter also includes an <code>Elevator</code> class for one cabin, with <code>__init__(self, elevator_id, floor=1)</code>. The tests never call it directly. Its other methods are up to you.</p>

<h3>Cabins</h3>
<ul>
  <li>Cabins are numbered from <code>0</code> to <code>elevators - 1</code>. Floors run from <code>1</code> to <code>floors</code>.</li>
  <li>Each cabin has a floor, a direction, a set of <strong>stops</strong>, and an in-service flag.</li>
  <li>Direction is <code>'up'</code>, <code>'down'</code> or <code>'idle'</code>.</li>
  <li>A new cabin is on floor 1, idle, in service, with no stops.</li>
  <li>Adding a floor that is already a stop changes nothing.</li>
</ul>

<h3>Direction rule</h3>
<p>To recompute its direction, a cabin applies these rules in order:</p>
<ol>
  <li>If the direction is <code>'up'</code> and some stop is above the current floor, it stays <code>'up'</code>.</li>
  <li>If the direction is <code>'down'</code> and some stop is below the current floor, it stays <code>'down'</code>.</li>
  <li>Otherwise, if some stop is above the current floor, it becomes <code>'up'</code>.</li>
  <li>Otherwise, if some stop is below the current floor, it becomes <code>'down'</code>.</li>
  <li>Otherwise it becomes <code>'idle'</code>.</li>
</ol>
<p>The direction is recomputed after a stop is added, after a door opens, and before a move. It is not recomputed after a move. A cabin that just arrived at its last stop still shows the direction it moved in.</p>

<h3>ElevatorSystem(elevators, floors)</h3>
<p>Create <code>elevators</code> cabins in a building with <code>floors</code> floors. The constructor does no validation.</p>

<h3>ElevatorSystem.request_external(floor, direction)</h3>
<p>Handle a hallway call at <code>floor</code> going <code>direction</code>. Add <code>floor</code> as a stop of one cabin and return that cabin's id.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>floor</code> is not in <code>1..floors</code>, raise <code>ValueError('bad floor: &lt;floor&gt;')</code>, for example <code>'bad floor: 6'</code>. This check comes first.</li>
  <li>If <code>direction</code> is not <code>'up'</code> or <code>'down'</code>, raise <code>ValueError('bad direction: &lt;direction&gt;')</code>, for example <code>'bad direction: sideways'</code>.</li>
  <li>If no cabin is in service, return <code>-1</code>. The call is dropped.</li>
  <li>Otherwise, score every cabin in service and give the call to the lowest score. A tie goes to the lowest id.</li>
  <li>For a cabin on floor <code>c</code>, let <code>d = abs(floor - c)</code>. The <strong>score</strong> is <code>d</code> if any of these hold:
    <ul>
      <li>the cabin is idle,</li>
      <li>the cabin is going <code>'up'</code>, the call is <code>'up'</code>, and <code>floor &gt;= c</code>,</li>
      <li>the cabin is going <code>'down'</code>, the call is <code>'down'</code>, and <code>floor &lt;= c</code>.</li>
    </ul>
    In every other case, the score is <code>d + floors</code>.</li>
</ul>

<h3>ElevatorSystem.request_internal(elevator_id, floor)</h3>
<p>Handle a button pressed inside cabin <code>elevator_id</code>. Add <code>floor</code> as a stop of that cabin only.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>floor</code> is not in <code>1..floors</code>, raise <code>ValueError('bad floor: &lt;floor&gt;')</code>. This check applies even if the cabin is out of service.</li>
  <li>If the cabin is out of service, ignore the request.</li>
  <li>The stop is never given to another cabin by this call.</li>
</ul>

<h3>ElevatorSystem.set_service(elevator_id, in_service)</h3>
<p>Take a cabin out of service (<code>False</code>) or put it back (<code>True</code>).</p>
<p>Requirements:</p>
<ul>
  <li>If the cabin is already in the requested state, do nothing.</li>
  <li>Taking a cabin out removes all its stops and sets it idle. Its floor does not change.</li>
  <li>Each removed stop, in ascending floor order, goes to the in-service cabin with the smallest <code>abs(stop - cabin floor)</code>. A tie goes to the lowest id. The receiving cabin recomputes its direction.</li>
  <li>If no cabin is left in service, the removed stops are lost.</li>
  <li>Putting a cabin back makes it idle with no stops, on the floor where it was taken out.</li>
  <li>A cabin out of service takes no calls, ignores internal requests, and does nothing on a tick.</li>
</ul>

<h3>ElevatorSystem.step()</h3>
<p>Run one tick. Return the events it produced, in cabin id order, or <code>[]</code> if nothing happened.</p>
<p>Requirements:</p>
<ul>
  <li>Each cabin in service does exactly one of the following, checked in order. Cabins out of service are skipped.</li>
  <li>If the current floor is a stop: remove that stop, recompute the direction, and produce <code>'E&lt;id&gt; open &lt;floor&gt;'</code>. The cabin does not move this tick.</li>
  <li>Otherwise, if the cabin has stops: recompute the direction, move one floor in that direction, and produce <code>'E&lt;id&gt; move &lt;new floor&gt; &lt;direction&gt;'</code>, for example <code>'E0 move 4 up'</code>.</li>
  <li>Otherwise: set the direction to idle and produce nothing.</li>
  <li>Arriving at a stop and opening the door happen on separate ticks.</li>
</ul>

<h3>ElevatorSystem.status()</h3>
<p>Return one segment per cabin, in id order, joined by <code>' | '</code>.</p>
<p>Requirements:</p>
<ul>
  <li>A segment is <code>'E&lt;id&gt; &lt;floor&gt; &lt;direction&gt; &lt;stops&gt;'</code>, for example <code>'E0 3 up 5,7'</code>.</li>
  <li>Stops are sorted ascending and joined by commas with no spaces. A cabin with no stops shows <code>'-'</code>.</li>
  <li>A cabin out of service shows <code>'oos'</code> as its direction.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>elevators</code> and <code>floors</code> are positive integers.</li>
  <li><code>elevator_id</code> is always a valid cabin id.</li>
  <li><code>floor</code> is an integer. <code>direction</code> is a string.</li>
</ul>

<h3>Important</h3>
<p>The tests check the return value of every <code>request_external</code>, <code>step</code> and <code>status</code> call, and the exact message of every <code>ValueError</code>.</p>
<p>The direction is not recomputed after a move. A cabin that moves up onto its last stop shows <code>'up'</code> in the status until the door opens on the next tick, as in <code>'E0 3 up 3'</code> below.</p>

<h3>Example</h3>
<pre><code>system = ElevatorSystem(2, 5)
system.request_external(3, 'up')  # 0
system.step()                     # ['E0 move 2 up']
system.step()                     # ['E0 move 3 up']
system.status()                   # 'E0 3 up 3 | E1 1 idle -'
system.request_internal(1, 5)     # None, E1 now has a stop at 5
system.set_service(1, False)      # None, the stop at 5 moves to E0
system.set_service(1, True)       # None, E1 is back, idle with no stops</code></pre>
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
