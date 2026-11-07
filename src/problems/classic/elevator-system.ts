import type { Problem, TestCase } from '../types'
import referencePython from './elevator-system.reference.py?raw'
import runnerPython from './elevator-system.runner.py?raw'
import starterPython from './elevator-system.starter.py?raw'

const description = `
<h3>The idea</h3>
<p>A building has a bank of elevators. People press a button in the hallway
to call a cabin, and press a floor button once they are inside. Your system
decides which cabin answers each hallway call, and moves the cabins one tick at
a time.</p>

<p>This problem has two parts, like the real interview. Part 1 is the basic
bank. Part 2 is the follow-up the interviewer asks next, and it opens once
Part 1 passes.</p>

<pre><code>class ElevatorSystem:
    def __init__(self, elevators, floors)
    def request_external(self, floor, direction) -&gt; int
    def request_internal(self, elevator_id, floor) -&gt; None
    def step(self) -&gt; list[str]
    def status(self) -&gt; str</code></pre>

<p>The starter also has an <code>Elevator</code> class for one cabin, with
<code>__init__(self, elevator_id, floor=1)</code>. The tests never call it
directly. Its other methods are up to you.</p>

<h3>Cabins</h3>
<ul>
  <li>Cabins are numbered <code>0</code> to <code>elevators - 1</code>. Floors are numbered <code>1</code> to <code>floors</code>.</li>
  <li>Each cabin has a floor, a direction, and a set of <strong>stops</strong>: the floors where it still has to open its door.</li>
  <li>The direction is <code>'up'</code>, <code>'down'</code> or <code>'idle'</code>.</li>
  <li>A new cabin is on floor 1, idle, with no stops.</li>
  <li>Adding a floor that is already a stop changes nothing.</li>
</ul>

<h3>The direction rule</h3>
<p>A cabin keeps going the way it is going while it has stops ahead. To work
out its direction, a cabin checks these in order and takes the first that fits:</p>
<ol>
  <li>It is going <code>'up'</code> and some stop is above it: it stays <code>'up'</code>.</li>
  <li>It is going <code>'down'</code> and some stop is below it: it stays <code>'down'</code>.</li>
  <li>Some stop is above it: it becomes <code>'up'</code>.</li>
  <li>Some stop is below it: it becomes <code>'down'</code>.</li>
  <li>Otherwise it becomes <code>'idle'</code>.</li>
</ol>
<p>A cabin works out its direction again after a stop is added, after its door
opens, and just before it moves. It does <strong>not</strong> do it after a
move. So a cabin that just arrived at its last stop still shows the direction
it moved in, until its door opens.</p>

<h3>Rules for every part</h3>
<ul>
  <li><code>elevators</code> and <code>floors</code> are positive integers. The constructor does no checks.</li>
  <li><code>elevator_id</code> is always a real cabin id. <code>floor</code> is an integer and <code>direction</code> is a string, but either one can be bad.</li>
  <li>A bad floor is one outside <code>1..floors</code>. It raises <code>ValueError('bad floor: &lt;floor&gt;')</code>, for example <code>'bad floor: 6'</code>.</li>
  <li>Cabins always act in id order, so events and status lines come out in id order too.</li>
  <li>The tests check every value <code>request_external</code>, <code>step</code> and <code>status</code> return, and the exact message of every <code>ValueError</code>.</li>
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
    'A multi-cabin elevator bank with a scored dispatcher and cabins that sweep on their own, then cabins that go out of service and hand their stops to the others.',
  description,
  levels: [
    {
      level: 1,
      minutes: 45,
      title: 'Dispatch and move',
      goal: 'request_external, request_internal, step and status',
      description: 'Give hallway calls to cabins, sweep them floor by floor, and report where they are.',
      statement: `
<h3>Part 1: dispatch and move</h3>
<p>Build the bank. Give hallway calls to cabins, take the buttons pressed
inside cabins, run ticks, and report where every cabin is.</p>

<h3>request_external(floor, direction)</h3>
<p>Someone on <code>floor</code> pressed the hallway button for
<code>direction</code>. Give the call to one cabin: add <code>floor</code> as a
stop of that cabin, and return its id.</p>
<ul>
  <li>If <code>floor</code> is bad, raise <code>ValueError('bad floor: &lt;floor&gt;')</code>. Check this first.</li>
  <li>If <code>direction</code> is not <code>'up'</code> or <code>'down'</code>, raise <code>ValueError('bad direction: &lt;direction&gt;')</code>, for example <code>'bad direction: sideways'</code>.</li>
  <li>Score every cabin and pick the lowest score. A tie goes to the lowest id.</li>
</ul>
<p>The <strong>score</strong> of a cabin on floor <code>c</code> starts from
the distance <code>d = abs(floor - c)</code>:</p>
<ul>
  <li>It is <code>d</code> when the cabin is idle.</li>
  <li>It is also <code>d</code> when the cabin is already heading to the call: going <code>'up'</code> with an <code>'up'</code> call and <code>floor &gt;= c</code>, or going <code>'down'</code> with a <code>'down'</code> call and <code>floor &lt;= c</code>.</li>
  <li>In every other case it is <code>d + floors</code>. Having to turn around costs a whole building.</li>
</ul>

<h3>request_internal(elevator_id, floor)</h3>
<p>Someone inside cabin <code>elevator_id</code> pressed <code>floor</code>.
Add <code>floor</code> as a stop of that cabin only, and return nothing.</p>
<ul>
  <li>If <code>floor</code> is bad, raise <code>ValueError('bad floor: &lt;floor&gt;')</code>.</li>
  <li>This stop is never given to another cabin.</li>
</ul>

<h3>step()</h3>
<p>Run one tick. Each cabin, in id order, does exactly one of these, checked
in order:</p>
<ol>
  <li>Its floor is one of its stops: remove that stop, work out its direction again, and open the door. The event is <code>'E&lt;id&gt; open &lt;floor&gt;'</code>. The cabin does not move this tick.</li>
  <li>It still has stops: work out its direction again, then move one floor that way. The event is <code>'E&lt;id&gt; move &lt;new floor&gt; &lt;direction&gt;'</code>, for example <code>'E0 move 4 up'</code>.</li>
  <li>It has no stops: it becomes idle. No event.</li>
</ol>
<p>Return the list of events, or <code>[]</code> if nothing happened. Arriving
at a stop and opening the door take two separate ticks.</p>

<h3>status()</h3>
<p>Return one part per cabin, in id order, joined by <code>' | '</code>.</p>
<ul>
  <li>A part is <code>'E&lt;id&gt; &lt;floor&gt; &lt;direction&gt; &lt;stops&gt;'</code>, for example <code>'E0 3 up 5,7'</code>.</li>
  <li>Stops are sorted from low to high and joined by commas, no spaces. A cabin with no stops shows <code>'-'</code>.</li>
</ul>

<h3>Example</h3>
<pre><code>system = ElevatorSystem(2, 5)
system.request_external(3, 'up')  # 0, both are idle on floor 1, the tie goes to E0
system.step()                     # ['E0 move 2 up']
system.step()                     # ['E0 move 3 up']
system.status()                   # 'E0 3 up 3 | E1 1 idle -', still 'up' until the door opens
system.request_internal(1, 5)     # None, E1 now has a stop at 5
system.step()                     # ['E0 open 3', 'E1 move 2 up']
system.status()                   # 'E0 3 idle - | E1 2 up 5'</code></pre>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Out of service',
      goal: 'Take a cabin out and hand its stops to the others',
      description: 'The follow-up: one more method that takes a cabin out of service and puts it back.',
      statement: `
<h3>Part 2: out of service</h3>
<p>The interviewer's follow-up: "A cabin breaks down. Let an operator take it
out of service and put it back later. What happens to the people it was going
to pick up?"</p>
<p>Add one method.</p>

<pre><code>def set_service(self, elevator_id, in_service) -&gt; None</code></pre>

<h3>What changes</h3>
<ul>
  <li><code>set_service(id, False)</code> takes a cabin out of service. <code>set_service(id, True)</code> puts it back. If the cabin is already in that state, nothing happens.</li>
  <li>Taking a cabin out removes all its stops and makes it idle. Its floor does not change.</li>
  <li>Its removed stops are handed out one at a time, lowest floor first. Each one goes to the cabin in service closest to it, by <code>abs(stop - cabin floor)</code>, and a tie goes to the lowest id. There is no direction term here. The cabin that gets the stop works out its direction again.</li>
  <li>If no cabin is left in service, the removed stops are lost.</li>
  <li>A cabin out of service takes no hallway calls, ignores buttons pressed inside it, does nothing on a tick, and shows <code>'oos'</code> as its direction in <code>status()</code>, like <code>'E1 4 oos -'</code>.</li>
  <li><code>request_external</code> only scores cabins in service. If none is in service, it returns <code>-1</code> and the call is dropped. A bad floor or a bad direction still raises first.</li>
  <li><code>request_internal</code> on a cabin out of service still raises for a bad floor. A good floor is ignored.</li>
  <li>Putting a cabin back makes it idle with no stops, on the floor where it was taken out.</li>
</ul>

<h3>Why this is harder</h3>
<p>In Part 1 every cabin always works, and a stop stays with its cabin until
the door opens. So a Part 1 system can score every cabin and never move a stop.
Now a cabin can vanish with stops still owed. Those stops must go somewhere,
and by a different rule than dispatch, because a leftover stop has no call
direction to compare. Every method also has to ask whether a cabin is in
service.</p>

<h3>Example</h3>
<pre><code>system = ElevatorSystem(2, 10)
system.request_internal(0, 4)
system.request_internal(0, 9)
system.status()               # 'E0 1 up 4,9 | E1 1 idle -'
system.set_service(0, False)  # both stops go to E1, the only cabin left
system.status()               # 'E0 1 oos - | E1 1 up 4,9'
system.step()                 # ['E1 move 2 up']
system.set_service(0, True)
system.status()               # 'E0 1 idle - | E1 2 up 4,9'</code></pre>
`,
    },
  ],
  hints: [
    'Part 1: write the direction rule as one method on the cabin, and call it after every change to the stops. Scattering it is what makes this problem go wrong.',
    'A stop set plus that one rule is the whole sweep. There is no queue and no sorting.',
    'Opening a door uses up the tick. A cabin that arrives and opens in the same step passes half the tests and fails the other half.',
    'The score is three cases and a tie break. Write it exactly as stated, then pick with min over the cabins and the key (score, id).',
    'Part 2: give the cabin an in service flag, and check it everywhere cabins are used: dispatch, buttons inside the cabin, step and status.',
    'Part 2: handing over stops is not dispatch. It is the nearest cabin by plain distance, with no direction term, one stop at a time from the lowest floor.',
  ],
  editorial: `
<h3>Part 1: the cabin drives itself</h3>
<p>This is a simulation with two jobs, and they want two classes. Each cabin is
a small state machine: a floor, a direction, and a set of stops it owes. The
system is the dispatcher: it picks a cabin for each hallway call and asks every
cabin to step. The scoring rule is just arithmetic. What the interviewer is
really watching is whether the cabin drives itself.</p>

<table>
  <tr><th>Class</th><th>Owns</th><th>Answers</th></tr>
  <tr><td>Elevator</td><td>floor, direction, the stop set</td><td>which way am I going, what do I do this tick</td></tr>
  <tr><td>ElevatorSystem</td><td>the cabins and the floor count</td><td>who takes this call, step everyone, report status</td></tr>
</table>

<p>Write the direction rule once, as a method on the cabin, and call it after
every change to the stops.</p>

<pre><code>def retarget(self):
    above = any(stop &gt; self.floor for stop in self.stops)
    below = any(stop &lt; self.floor for stop in self.stops)
    if self.direction == 'up' and above:   return      # keep sweeping
    if self.direction == 'down' and below: return
    self.direction = 'up' if above else ('down' if below else 'idle')

def step(self):
    if self.floor in self.stops:            # 1. open, and that uses the tick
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
  <li>A stop set plus <code>retarget</code> is the whole sweep. There is no queue and no sorting. "Keep going while there is work ahead" is the classic SCAN policy, the same one disk schedulers use.</li>
  <li>Remove a stop when the door opens, not when the cabin arrives. That is what keeps the status line honest.</li>
  <li>Dispatch is three cases and a tie break: <code>min(cabins, key=lambda e: (score(e), e.id))</code>.</li>
</ul>
<p>Common traps: working out the direction only when a stop is added, so a
cabin sails past the end of its sweep. Treating the stops as a queue in the
order they were pressed, so the cabin goes up and down like a yo-yo. Arriving
and opening in the same tick. Dispatching a button pressed inside a cabin, so
another cabin goes to a floor nobody called from.</p>

<h3>Part 2: a cabin can disappear</h3>
<p>Part 1 can assume every cabin always works, and that a stop stays with its
cabin. Out of service breaks both. Give the cabin an in service flag, and let
it hand back its stops when it stands down:</p>
<pre><code>def set_service(self, elevator_id, in_service):
    elevator = self.elevators[elevator_id]
    if elevator.in_service == in_service:
        return
    if in_service:
        elevator.return_to_service()
        return
    orphans = elevator.go_out_of_service()
    others = [e for e in self.elevators if e.in_service]
    for floor in orphans:
        if not others:
            break
        best = min(others, key=lambda e: (abs(floor - e.floor), e.id))
        best.add_stop(floor)</code></pre>
<ul>
  <li>The system never sets a floor or a direction itself. It hands the stops over through the same <code>add_stop</code> that dispatch uses, so the cabin that gets them works out its direction by its own rule. That is why this part is only a few lines.</li>
  <li>Handing over is a different rule from dispatch. A leftover stop has no call direction, so there is nothing to compare against. It is plain nearest cabin.</li>
  <li>The flag has to be checked everywhere: dispatch skips the cabin, a button inside it is ignored, a tick does nothing, and the status shows <code>oos</code>.</li>
</ul>
<p>The traps: leaving the stops on the cabin that went out, so those people
are never picked up, and reusing the dispatch score for the handover.</p>

<h3>Complexity</h3>
<ul>
  <li><code>step</code>: O(c * s) for c cabins with s stops each, because <code>retarget</code> scans the stop set. Two sorted structures per cabin would make it O(log s), but buildings have few floors, so the scan is fine.</li>
  <li><code>request_external</code>: O(c * s), for the same reason.</li>
  <li><code>set_service</code>: O(s * c), since each leftover stop picks its cabin on its own.</li>
</ul>

<h3>What else they might ask</h3>
<ul>
  <li><strong>Capacity.</strong> Once cabins carry people, a full cabin must skip a hallway call, and the score needs a load term.</li>
  <li><strong>Starvation.</strong> A cabin that keeps sweeping can leave a call waiting a long time. An age term in the score fixes it, at some cost to throughput.</li>
  <li><strong>Express zones.</strong> Some cabins only serve some floors. That is a filter on the list of candidates, not a change to the cabin.</li>
  <li><strong>Busy hours.</strong> The morning rush up and the evening rush down want different dispatch policies. That is the Strategy pattern over the dispatcher.</li>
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
