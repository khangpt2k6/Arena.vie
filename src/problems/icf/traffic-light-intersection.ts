import type { Problem, TestCase } from '../types'
import referencePython from './traffic-light-intersection.reference.py?raw'
import runnerPython from './traffic-light-intersection.runner.py?raw'
import starterPython from './traffic-light-intersection.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Build the traffic light controller for one road junction. The approaches
take the green one at a time. Time moves only when the caller ticks the
junction. The requirements come in four levels. Each level adds methods and
rules to the same class.</p>

<p>Implement the following class:</p>

<pre><code>class Intersection:
    def __init__(self, green_ticks: int, yellow_ticks: int, directions: list[str])</code></pre>

<p>Each level lists the methods it adds.</p>

<p class="note">Levels 1 to 3 are the core. Level 4 is stretch: interviewers
usually only talk it through. Code it afterwards for extra practice.</p>

<h3>Approaches</h3>
<ul>
  <li><code>directions</code> lists the approaches, for example <code>["north", "east"]</code>. The list order is the order in which the approaches take the green.</li>
  <li>Each approach shows one colour: <code>"green"</code>, <code>"yellow"</code> or <code>"red"</code>.</li>
  <li>At most one approach is green or yellow at any tick. Every other approach is red.</li>
  <li>Direction names are compared exactly.</li>
</ul>

<h3>Ticks</h3>
<p>The junction counts ticks from <code>0</code>. At tick <code>0</code> the
first approach in <code>directions</code> is green.</p>

<h3>Errors</h3>
<ul>
  <li>The constructor raises <code>ValueError("directions must not repeat")</code> if a direction appears twice in <code>directions</code>.</li>
  <li>A method that takes a direction raises <code>ValueError("unknown direction")</code> if the junction has no approach with that name.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>green_ticks</code> is an <code>int</code> of at least <code>1</code>.</li>
  <li><code>yellow_ticks</code> is an <code>int</code> of <code>0</code> or more.</li>
  <li><code>directions</code> has at least one entry. A junction with one approach is valid.</li>
  <li>Direction names are non-empty strings without spaces.</li>
</ul>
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
<h3>Objective</h3>
<p>Give the green to each approach in turn on a fixed timer.</p>

<p>This level adds:</p>

<pre><code>class Intersection:
    def tick(self) -&gt; str
    def light(self, direction: str) -&gt; str
    def green(self) -&gt; str
    def lights(self) -&gt; list[str]
    def elapsed(self) -&gt; int</code></pre>

<h3>The cycle</h3>
<ul>
  <li>At every tick the junction is in one phase: the green of one approach, or the yellow of one approach.</li>
  <li>A green lasts <code>green_ticks</code> ticks. A yellow lasts <code>yellow_ticks</code> ticks.</li>
  <li>When an approach's green ends, its yellow starts. When its yellow ends, the next approach in <code>directions</code> gets its green. After the last approach, the first approach is next.</li>
  <li>If <code>yellow_ticks</code> is <code>0</code>, there is no yellow. The next approach's green starts as soon as the green ends.</li>
  <li>With a single approach, that approach gets the green again after its yellow.</li>
</ul>
<p>With <code>green_ticks = 2</code>, <code>yellow_ticks = 1</code> and
<code>["north", "east"]</code>: north is green at ticks 0 and 1 and yellow at
tick 2. East is green at ticks 3 and 4 and yellow at tick 5. North is green
again at tick 6.</p>

<h3>Intersection.tick()</h3>
<p>Advance the clock by one tick and return the phase at the new tick.</p>
<p>Requirements:</p>
<ul>
  <li>Return <code>f"{direction} {colour}"</code> for the approach that holds the phase, for example <code>"north green"</code> or <code>"north yellow"</code>.</li>
</ul>

<h3>Intersection.light(direction)</h3>
<p>Return the colour of the approach now: <code>"green"</code>,
<code>"yellow"</code> or <code>"red"</code>.</p>

<h3>Intersection.green()</h3>
<p>Return the approach that is green now.</p>
<p>Requirements:</p>
<ul>
  <li>Return <code>"-"</code> if no approach is green. During a yellow, no approach is green.</li>
</ul>

<h3>Intersection.lights()</h3>
<p>Return one entry per approach, in the order of <code>directions</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Each entry is <code>f"{direction} {colour}"</code>, for example <code>"east red"</code>.</li>
</ul>

<h3>Intersection.elapsed()</h3>
<p>Return the number of ticks since the junction was built.</p>

<h3>Important</h3>
<p>The tests check every return value.</p>
<p><code>tick()</code> returns the phase after the clock has moved. The first
call returns the phase at tick 1, not tick 0.</p>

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
<h3>Objective</h3>
<p>Let an emergency vehicle book the next green for an approach.</p>

<p>This level adds:</p>

<pre><code>class Intersection:
    def request(self, direction: str) -&gt; int
    def pending(self) -&gt; str</code></pre>

<h3>Bookings</h3>
<ul>
  <li>At most one approach is booked at a time. A new booking replaces the earlier one.</li>
  <li>When the next green is due, a booked approach gets it instead of the next approach in the list. The booking is then cleared.</li>
  <li>After that green, the order continues from the approach that was let through. The approach after it in <code>directions</code> is next.</li>
</ul>

<h3>Intersection.request(direction)</h3>
<p>Book the next green for <code>direction</code> and return the tick at which
it gets the green.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>direction</code> is green now, change nothing and return <code>elapsed()</code>.</li>
  <li>If another approach is green and <code>yellow_ticks</code> is above <code>0</code>, end that green now and start its yellow, which lasts a full <code>yellow_ticks</code>. Book <code>direction</code>. Return <code>elapsed() + yellow_ticks</code>.</li>
  <li>If another approach is green and <code>yellow_ticks</code> is <code>0</code>, give <code>direction</code> the green now, lasting a full <code>green_ticks</code>. Nothing is booked. Return <code>elapsed()</code>.</li>
  <li>If an approach is yellow, the yellow keeps running. Book <code>direction</code>. Return <code>elapsed()</code> plus the ticks left in the yellow. This also applies when <code>direction</code> is the approach that is yellow.</li>
</ul>
<p>The ticks left in a phase are the number of <code>tick()</code> calls until
the phase ends.</p>

<h3>Intersection.pending()</h3>
<p>Return the booked approach, or <code>"-"</code> if none is booked.</p>

<h3>Important</h3>
<p>The tests check every return value.</p>
<p>After a booked green, the order continues from the booked approach, not
from the approach that was cut short. With <code>["north", "east",
"south"]</code> and a booking for south, north is next after south.</p>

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
<h3>Objective</h3>
<p>Count the vehicles on each approach and pass over approaches with nobody on
them.</p>

<p>This level adds:</p>

<pre><code>class Intersection:
    def arrive(self, direction: str) -&gt; int
    def waiting(self, direction: str) -&gt; int</code></pre>

<h3>Vehicles</h3>
<ul>
  <li>Every approach starts with <code>0</code> vehicles waiting.</li>
  <li>When <code>tick()</code> is called during an approach's green, one vehicle leaves that approach before the clock moves, if it has any.</li>
  <li>No vehicle leaves during a yellow. No vehicle leaves an approach that is red.</li>
  <li>A count never goes below <code>0</code>.</li>
</ul>

<h3>Choosing the next green</h3>
<p>When the next green is due, it goes to:</p>
<ol>
  <li>The booked approach, if there is one.</li>
  <li>Otherwise, if any approach has a vehicle waiting: the first approach with a vehicle waiting, searching from the approach after the current one in <code>directions</code> order and wrapping around. The current approach is checked last, so it gets the green again if it is the only one with vehicles.</li>
  <li>Otherwise, the next approach in <code>directions</code>, as at level 1.</li>
</ol>
<p>The counts used are the ones after the vehicle that left on this tick.</p>

<h3>Intersection.arrive(direction)</h3>
<p>Add one vehicle to the approach and return the number of vehicles now
waiting on it.</p>

<h3>Intersection.waiting(direction)</h3>
<p>Return the number of vehicles waiting on the approach.</p>

<h3>Important</h3>
<p>The tests check every return value.</p>
<p>The vehicle that leaves on a tick is removed before the next green is
chosen. An approach whose last vehicle leaves on the final tick of its green
counts as empty for that choice.</p>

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
<h3>Objective</h3>
<p>Add a pedestrian crossing phase in which every approach is red.</p>

<p>This level adds:</p>

<pre><code>class Intersection:
    def press(self) -&gt; int
    def walk(self) -&gt; bool</code></pre>

<h3>The crossing</h3>
<ul>
  <li>A press asks for one crossing phase. It does not cut the current green or yellow short.</li>
  <li>The crossing starts when the current approach's turn ends: after its yellow, or after its green when <code>yellow_ticks</code> is <code>0</code>. A press during a yellow starts the crossing when that yellow ends.</li>
  <li>The crossing lasts <code>green_ticks</code> ticks.</li>
  <li>During the crossing every approach is red, <code>green()</code> returns <code>"-"</code>, <code>tick()</code> returns <code>"- walk"</code>, and no vehicle leaves any approach.</li>
  <li>When the crossing ends, the next green is chosen with the rules from level 3. The search starts from the approach that held the junction before the crossing.</li>
  <li>If an approach is booked when the crossing is due, the crossing runs first. The booked approach gets the green when the crossing ends.</li>
  <li>A <code>request()</code> that cuts a green short also brings forward a crossing that was asked for. The crossing starts when that yellow ends.</li>
</ul>

<h3>Intersection.press()</h3>
<p>Ask for a crossing and return the tick at which it opens.</p>
<p>Requirements:</p>
<ul>
  <li>During a green, return <code>elapsed()</code> plus the ticks left in the green plus <code>yellow_ticks</code>.</li>
  <li>During a yellow, return <code>elapsed()</code> plus the ticks left in the yellow.</li>
  <li>During the crossing, change nothing and return <code>elapsed()</code>.</li>
  <li>Pressing again before the crossing opens changes nothing. There is still one crossing.</li>
</ul>

<h3>Intersection.walk()</h3>
<p>Return <code>True</code> while the crossing is open, and <code>False</code>
otherwise.</p>

<h3>Intersection.request(direction) with a crossing</h3>
<ul>
  <li>During the crossing, <code>request()</code> books the approach and returns <code>elapsed()</code> plus the ticks left in the crossing.</li>
  <li>During a green or a yellow, <code>request()</code> returns the same value as at level 2, even when a crossing is also due. In that case the booked approach gets the green later than the returned tick, after the crossing.</li>
</ul>

<h3>Important</h3>
<p>The tests check every return value.</p>
<p>A press never interrupts the running phase. The crossing waits for the
current green and its yellow to finish.</p>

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
  loadTests: () =>
    import('./traffic-light-intersection.tests.json').then(
      (module) => module.default as TestCase[],
    ),
}
