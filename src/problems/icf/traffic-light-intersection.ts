import type { Problem } from '../types'
import { testsFrom } from '../tests'
import referencePython from './traffic-light-intersection.reference.py?raw'
import runnerPython from './traffic-light-intersection.runner.py?raw'
import starterPython from './traffic-light-intersection.starter.py?raw'

const description = `
<h3>Your task</h3>
<p>Build <code>Intersection(green_ticks, yellow_ticks, directions)</code> for a junction where approaches take turns. Later levels add emergency requests, vehicle counts, and a pedestrian crossing.</p>
<h3>Time and starting state</h3>
<ul>
<li>At tick 0, the first direction is green and all others are red. Time changes only through tick(). At most one direction is green or yellow.</li>
<li>Directions are a non-empty ordered list of case-sensitive names. Green lasts at least 1 tick; yellow may last 0 ticks. One direction is a valid junction.</li>
<li>Duplicate directions raise <code>ValueError("directions must not repeat")</code>. A method given an unknown direction raises <code>ValueError("unknown direction")</code>.</li>
</ul>
<pre><code>class Intersection:
    def __init__(self, green_ticks: int, yellow_ticks: int, directions: list[str])</code></pre>
<p>Each level builds on the earlier levels. Implement the public methods shown in the starter; helper classes and internal structure are your choice.</p>
<p class="note">Levels 1 to 3 are the core. Level 4 is a stretch level.</p>
`

const source = `
<p>This follows the four level format of the 90 minute CodeSignal assessment,
where clearing levels 1 and 2 plus part of level 3 is a typical pass.</p>
`

export const trafficLightIntersection: Problem = {
  slug: 'traffic-light-intersection',
  title: 'Traffic Light Intersection',
  difficulty: 'Medium',
  budgetMinutes: 45,
  category: 'icf',
  group: 'simulation',
  topics: ['Simulation', 'State machine', 'Scheduling', 'Invariants'],
  oopFocus: [
    'Make the rule that must never break impossible to break',
    'Hold a phase once events stop the clock from implying it',
    'Add a rule to a running machine without disturbing the old ones',
  ],
  summary:
    'A junction that hands the green round in turn, then learns to yield to an ambulance, skip an empty approach and stop for a pedestrian.',
  description,
  source,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'The fixed cycle',
      goal: 'One approach at a time, on a timer',
      description: 'Hand the green round in a fixed order and report the junction.',
      statement: `
<h3>Your task</h3>
<p>Cycle through directions in list order, giving each a green phase followed by a yellow phase.</p>
<pre><code>class Intersection:
    def tick(self) -&gt; str
    def light(self, direction: str) -&gt; str
    def green(self) -&gt; str
    def lights(self) -&gt; list[str]
    def elapsed(self) -&gt; int</code></pre>
<h3>Phase timing</h3>
<ul>
<li>After green_ticks ticks, change green to yellow. After yellow_ticks more ticks, start the next direction's green. Wrap from the last direction to the first.</li>
<li>If yellow_ticks is 0, skip yellow. With green 2 and yellow 1, north is green at ticks 0 and 1, yellow at 2, and east starts green at 3.</li>
</ul>
<h3>Methods</h3>
<ul>
<li><code>tick()</code>: advance by one tick and return the new phase as <code>"DIRECTION COLOUR"</code>. The first call reports tick 1.</li>
<li><code>light(direction)</code>: return green, yellow, or red for that direction.</li>
<li><code>green()</code>: return the green direction, or <code>"-"</code> during yellow.</li>
<li><code>lights()</code>: return <code>"DIRECTION COLOUR"</code> for every direction in list order.</li>
<li><code>elapsed()</code>: return ticks since construction.</li>
</ul>

<h3>Example</h3>
<pre><code>junction = Intersection(2, 1, ["north", "east"])

junction.green()           # "north"
junction.lights()          # ["north green", "east red"]
junction.light("north")    # "green"
junction.tick()            # "north green"
junction.green()           # "north"
junction.tick()            # "north yellow"
junction.green()           # "-"
junction.elapsed()         # 2</code></pre>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'The ambulance',
      goal: 'An event that the clock cannot predict',
      description: 'Let an emergency book the next green and cut the current one short.',
      statement: `
<h3>Your task</h3>
<p>Let an emergency request choose the next green. Keep only one pending request; a new request replaces it.</p>
<pre><code>class Intersection:
    def request(self, direction: str) -&gt; int
    def pending(self) -&gt; str</code></pre>
<h3>request(direction)</h3>
<ul>
<li>If that direction is already green, change nothing and return the current tick.</li>
<li>If another direction is green and yellow_ticks is positive, end green now, start a full yellow, and book the requested direction. Return <code>elapsed() + yellow_ticks</code>.</li>
<li>If another direction is green and yellow_ticks is 0, switch immediately to a full green for the requested direction, leave no pending request, and return the current tick.</li>
<li>During yellow, leave the phase running and book the requested direction, including the direction currently yellow. Return the current tick plus the ticks left in yellow.</li>
</ul>
<h3>After the request</h3>
<ul>
<li>Consume the booking when that green starts. After it, continue from the following direction in list order, rather than from the interrupted direction.</li>
<li><code>pending()</code> returns the booked direction or <code>"-"</code>. Ticks left in a phase means the number of tick calls until it ends.</li>
</ul>

<h3>Example</h3>
<pre><code>junction = Intersection(3, 1, ["north", "east", "south"])

junction.tick()              # "north green"
junction.request("south")    # 2
junction.pending()           # "south"
junction.green()             # "-"
junction.tick()              # "south green"
junction.green()             # "south"
junction.pending()           # "-"
junction.tick()              # "south green"
junction.elapsed()           # 3</code></pre>
<p>The request at tick 1 cuts north's green short. North is yellow at tick 1,
and south is green from tick 2.</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'The sensor',
      goal: 'Give the green to an approach that has somebody on it',
      description: 'Count what is waiting and pass over an approach with nobody on it.',
      statement: `
<h3>Your task</h3>
<p>Track waiting vehicles and skip empty approaches when choosing the next green.</p>
<pre><code>class Intersection:
    def arrive(self, direction: str) -&gt; int
    def waiting(self, direction: str) -&gt; int</code></pre>
<h3>New methods and departures</h3>
<ul>
<li>Every direction starts with 0 waiting vehicles. <code>arrive(direction)</code> adds one and returns the new count. <code>waiting(direction)</code> returns the count.</li>
<li>At the start of tick, remove one waiting vehicle from the currently green direction if it has any. Then advance time. Red and yellow directions release no vehicles.</li>
</ul>
<h3>Choose the next green</h3>
<ul>
<li>A booked direction wins first. Otherwise, if vehicles are waiting anywhere, scan from the direction after the current one and wrap around. Pick the first non-empty direction; check the current one last.</li>
<li>If all directions are empty, use the ordinary next direction. Use counts after this tick's departure when making the choice.</li>
</ul>

<h3>Example</h3>
<pre><code>junction = Intersection(2, 0, ["north", "east", "south"])

junction.arrive("south")     # 1
junction.waiting("south")    # 1
junction.tick()              # "north green"
junction.tick()              # "south green"
junction.green()             # "south"
junction.waiting("south")    # 1
junction.tick()              # "south green"
junction.waiting("south")    # 0</code></pre>
<p>East has nobody on it, so it is passed over.</p>
`,
    },
    {
      level: 4,
      minutes: 15,
      stretch: true,
      title: 'The crossing',
      goal: 'A slot that belongs to no approach at all',
      description: 'Insert an all red phase for pedestrians, then resume.',
      statement: `
<h3>Your task</h3>
<p>Stretch: add a pedestrian phase with all directions red. A press waits for the current approach's turn to finish.</p>
<pre><code>class Intersection:
    def press(self) -&gt; int
    def walk(self) -&gt; bool</code></pre>
<h3>Crossing timing</h3>
<ul>
<li>The crossing starts after the current yellow, or after green if yellow_ticks is 0. It lasts green_ticks ticks. A press never interrupts the running phase.</li>
<li>During the crossing, lights are all red, green() returns <code>"-"</code>, tick returns <code>"- walk"</code>, and no vehicles leave.</li>
<li>After it, choose the next green using level 3 rules, scanning after the approach that held the junction before the crossing. A pending emergency request is served after the crossing.</li>
</ul>
<h3>New methods and requests</h3>
<ul>
<li><code>press()</code>: request one crossing and return its start tick: current tick plus remaining green and full yellow, or remaining yellow. Repeated presses before it opens do not queue extra crossings. During crossing, change nothing and return the current tick.</li>
<li><code>walk()</code>: return <code>True</code> during crossing and <code>False</code> otherwise.</li>
<li>During crossing, request(direction) books that direction and returns the crossing's end tick. During green or yellow it keeps its level 2 return value, even if a pending crossing delays the actual green.</li>
<li>An emergency request that cuts a green short also brings a pending crossing forward: it starts at the end of the resulting yellow.</li>
</ul>

<h3>Example</h3>
<pre><code>junction = Intersection(2, 1, ["north", "east"])

junction.press()      # 3
junction.walk()       # False
junction.tick()       # "north green"
junction.tick()       # "north yellow"
junction.green()      # "-"
junction.tick()       # "- walk"
junction.walk()       # True
junction.green()      # "-"
junction.elapsed()    # 3</code></pre>
`,
    },
  ],
  hints: [
    'Level 1 can be pure arithmetic on the tick count, and that is a genuinely good answer for level 1. Notice what level 2 does to it: once an ambulance can cut a green short, the phase is no longer a function of the clock, and the arithmetic has nowhere to put the interruption.',
    'Hold the phase instead. Which approach has the junction, whether it is green or yellow, and how many ticks are left in it. Every event after that is an edit to those three.',
    'Put the whole transition in one place. A tick that runs out of ticks asks one method what comes next, and every level adds a branch to that one method rather than a rule scattered over four.',
    'Level 3 has a trap. If an empty approach is always skipped then a junction nobody has arrived at skips everything, and every level 1 test breaks. Skip only when somebody is waiting somewhere.',
    'The crossing is a slot with no holder. If your phase is stored as a direction plus a colour, there is nowhere to put it, which is the hint that the phase wants to be its own thing rather than a field on an approach.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Can two approaches ever be green together?</strong> Ask, and say no out loud. It is the one rule the whole design protects, and naming it first is what justifies every later decision.</li>
  <li><strong>Is there a real clock?</strong> Ticks, not seconds. A junction driven by a timer thread cannot be tested at the moment a phase changes, which is the only interesting moment.</li>
  <li><strong>Does an emergency interrupt immediately?</strong> Worth pinning down. Cutting straight to green would put crossing traffic in the junction, so clearing time still has to be served. That answer is the difference between a design and a hazard.</li>
  <li><strong>Where does the order resume after an interruption?</strong> Say it before writing it. Carrying on from the approach that was let through is one answer, going back to where it was interrupted is another, and both are defensible as long as you pick one.</li>
  <li><strong>Does the junction know about cars?</strong> Not until level 3, and then only as a count. Keeping vehicles out of the model until they earn their place is what keeps the first two levels small.</li>
</ul>

<h3>What kind of problem is this</h3>
<ul>
  <li>A state machine that grows. The whole point is not the first design but how much of it survives three rounds of new requirements, which is what an interviewer is actually testing when they say "now suppose".</li>
  <li>Level 1 can be solved with no state at all beyond a counter, and that solution is elegant and correct. It is also a trap: it is the design most likely to be thrown away at level 2.</li>
  <li>Choosing the storing design at level 1, when the deriving one is shorter, is a bet on the follow-up. Saying out loud that you would derive if the cycle were truly fixed, and store because it is about to stop being fixed, is a better answer than either design on its own.</li>
</ul>

<h3>Why the arithmetic solution dies at level 2</h3>
<pre><code># Level 1 only. Correct, short, and a dead end.
position = self._elapsed % self._period
holder = self._directions[position // self._span]
within = position % self._span</code></pre>
<ul>
  <li>It says the phase is a function of the clock. An ambulance makes it a function of the clock and everything that has happened, and there is nowhere in that expression to put a history.</li>
  <li>Patching it with an offset almost works and then does not: a second interruption needs a second offset, and skipping an empty approach needs one per skip.</li>
  <li>The replacement is three fields, <code>_index</code>, <code>_phase</code> and <code>_left</code>, and a tick that decrements. Everything else in this problem is a rule about what happens when <code>_left</code> reaches zero.</li>
</ul>

<h3>One place where the next phase is chosen</h3>
<pre><code>def _advance(self):
    if self._phase == self.GREEN and self._yellow_ticks:
        ...          # clearing time first, always
    if self._phase != self.WALK and self._walk_wanted:
        ...          # then a crossing, if one was pressed
    self._index = self._next_index()   # then whose turn it is</code></pre>
<ul>
  <li>Four levels of rules, one method. Each level appends a branch, and the branches are in priority order, so reading the method top to bottom is reading the precedence.</li>
  <li>The alternative, a condition in <code>tick</code> and another in <code>request</code> and another in <code>press</code>, is how a junction ends up with two greens. The rules interact, so they belong where they can be seen interacting.</li>
  <li><code>_next_index</code> is the second half of the same idea. A booking wins, otherwise demand steers, otherwise plain order. Three levels of rule in three lines.</li>
</ul>

<h3>Keeping level 1 alive at level 4</h3>
<ul>
  <li>Every later feature is opt-in. No request, no arrival and no press means <code>_pending</code> is <code>None</code>, every count is zero and <code>_walk_wanted</code> is false, so the machine walks the plain cycle.</li>
  <li>The skipping rule is the one that nearly breaks it. "Skip an empty approach" on its own skips every approach on a junction nobody has arrived at. "Skip an empty approach when somebody is waiting somewhere" is the same rule with level 1 still standing underneath it.</li>
  <li>This is worth saying in an interview, because it is the difference between a feature and a regression, and it is the thing a follow-up most often breaks.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>tick</code>: O(1) amortised, and O(d) in the number of approaches on the tick that has to choose the next one, since it may scan the order for demand.</li>
  <li><code>light</code>, <code>green</code>, <code>elapsed</code>, <code>arrive</code>, <code>waiting</code>, <code>press</code>, <code>walk</code>: O(1).</li>
  <li><code>request</code>: O(d), because it looks the direction up in the order. A dict of positions makes it O(1).</li>
  <li><code>lights</code>: O(d), since it reports every approach. Memory is O(d) and does not grow with time.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>A colour field on each approach kept in step by hand, which is how two crossing greens happen.</li>
  <li>Deriving the phase from the clock and then trying to patch interruptions on top with offsets.</li>
  <li>Serving an emergency by going straight to green, with no clearing time, which puts traffic into a junction that is still occupied.</li>
  <li>Skipping empty approaches unconditionally, which stops a quiet junction cycling at all and breaks every earlier test.</li>
  <li>Letting the crossing interrupt a green rather than waiting for the slot to end.</li>
  <li>Forgetting to clear the booking once it is served, so the same approach is let through on every lap.</li>
  <li>Spreading the transition rules across <code>tick</code>, <code>request</code> and <code>press</code>, where they cannot be seen interacting.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Two junctions in a green wave.</strong> Coordination needs an offset per junction and a shared clock, and it is where a <code>Corridor</code> above the junctions earns its place.</li>
  <li><strong>Turn arrows.</strong> An approach stops being one light, and the safety rule becomes a table of which movements may run together rather than one approach at a time.</li>
  <li><strong>A minimum and maximum green.</strong> Demand can already extend a green implicitly; making the bounds explicit is what real controllers do, and it turns <code>_left</code> into a range.</li>
  <li><strong>Fairness.</strong> An approach with a queue that never gets the green because a busier one keeps winning is starvation, and the fix is a wait time per approach rather than a count.</li>
  <li><strong>Failure.</strong> A controller that stops ticking has to fall back to flashing amber, which is one more phase and a watchdog above the junction.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: testsFrom('traffic-light-intersection'),
}
