import type { Problem, TestCase } from '../types'
import referencePython from './traffic-light-intersection.reference.py?raw'
import runnerPython from './traffic-light-intersection.runner.py?raw'
import starterPython from './traffic-light-intersection.starter.py?raw'

const description = `
<p>Design the controller for one road junction. Each approach takes the green in turn, and the junction is the only thing that decides who has it. Time moves in ticks handed in by the caller; nothing runs on its own.</p>

<p>Implement the <code>Intersection</code> class:</p>
<pre><code>Intersection(green_ticks: int, yellow_ticks: int, directions: list[str])</code></pre>
<ul>
  <li><code>Intersection(green_ticks, yellow_ticks, directions)</code> builds a junction whose approaches take the green in the order given. The clock starts at zero with the first approach already green.</li>
</ul>

<h3>The rule that never breaks</h3>
<ul>
  <li>At most one approach is green at any tick. Every level adds something that changes who gets the green and when, and none of them may break this.</li>
  <li>Approach names are opaque strings, compared exactly and never parsed.</li>
</ul>

<h3>Validation</h3>
<ul>
  <li>No directions at all: <code>ValueError('there must be at least one direction')</code>.</li>
  <li>The same direction twice: <code>ValueError('directions must not repeat')</code>.</li>
  <li>A <code>green_ticks</code> below <code>1</code>: <code>ValueError('green ticks must be at least 1')</code>.</li>
  <li>A <code>yellow_ticks</code> below <code>0</code>: <code>ValueError('yellow ticks must be at least 0')</code>.</li>
  <li>A timing that is not a whole number: <code>ValueError('green ticks must be a whole number')</code> and <code>ValueError('yellow ticks must be a whole number')</code>.</li>
  <li>An approach the junction does not have: <code>ValueError('unknown direction')</code>.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li>Ticks are whole numbers. There is no wall clock and no timer.</li>
  <li>A junction of one approach is allowed.</li>
  <li>The clock only ever moves forward, and only when the caller moves it.</li>
</ul>
`

export const trafficLightIntersection: Problem = {
  slug: 'traffic-light-intersection',
  title: 'Traffic Light Intersection',
  difficulty: 'Medium',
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
  levels: [
    {
      level: 1,
      title: 'The fixed cycle',
      goal: 'One approach at a time, on a timer',
      description: 'Hand the green round in a fixed order and report the junction.',
      statement: `
<p>This level adds to the <code>Intersection</code> class:</p>
<pre><code>def tick(self) -> str
def light(self, direction: str) -> str
def green(self) -> str
def lights(self) -> list[str]
def elapsed(self) -> int</code></pre>
<ul>
  <li><code>tick()</code> advances the clock one tick and returns the phase that tick lands on.</li>
  <li><code>light(direction)</code> returns <code>'green'</code>, <code>'yellow'</code> or <code>'red'</code> for that approach.</li>
  <li><code>green()</code> returns the approach holding the green, or <code>'-'</code> when none is.</li>
  <li><code>lights()</code> returns one entry per approach, in the order the junction was built with.</li>
  <li><code>elapsed()</code> returns how many ticks have passed.</li>
</ul>

<h3>The cycle</h3>
<ul>
  <li>An approach holds the junction for <code>green_ticks</code> on green and then <code>yellow_ticks</code> on yellow. The next approach in the list takes over, and after the last one the order begins again.</li>
  <li>Every other approach reads <code>'red'</code> for that whole span, yellow included.</li>
  <li>Nobody holds the green during a yellow, so <code>green()</code> returns <code>'-'</code> there while <code>lights()</code> still shows the yellow.</li>
  <li>A <code>yellow_ticks</code> of <code>0</code> is allowed. The junction then steps straight from one green to the next.</li>
</ul>

<h3>Output format</h3>
<pre><code>tick and lights entry -> f'{direction} {colour}'</code></pre>
<ul>
  <li>An approach on green is <code>'north green'</code>.</li>
</ul>
`,
    },
    {
      level: 2,
      title: 'The ambulance',
      goal: 'An event that the clock cannot predict',
      description: 'Let an emergency book the next green and cut the current one short.',
      statement: `
<p>This level adds to the <code>Intersection</code> class:</p>
<pre><code>def request(self, direction: str) -> int
def pending(self) -> str</code></pre>
<ul>
  <li><code>request(direction)</code> books the next green for that approach and returns the tick it will get it.</li>
  <li><code>pending()</code> returns the approach a request is booked for, or <code>'-'</code> when none is.</li>
</ul>

<h3>Serving a request</h3>
<ul>
  <li>A request for the approach that is green right now changes nothing and returns the current tick. It already has what it asked for.</li>
  <li>A request during a green cuts that green short. Clearing time is still served: the junction goes to yellow for <code>yellow_ticks</code> and the booked approach takes the green after it.</li>
  <li>With <code>yellow_ticks</code> of <code>0</code> there is no clearing time to serve, so the booked approach takes the green immediately and the returned tick is the current one.</li>
  <li>A request during a yellow leaves that yellow alone and is served when it runs out.</li>
  <li>A second request replaces the first. Only one can be booked at a time.</li>
  <li>The booking is cleared the moment it is served, so <code>pending()</code> goes back to <code>'-'</code>.</li>
</ul>

<h3>After the emergency</h3>
<ul>
  <li>The order carries on from the approach that was let through, not from where it was interrupted. The approach after that one in the list is next.</li>
</ul>
`,
    },
    {
      level: 3,
      title: 'The sensor',
      goal: 'Give the green to an approach that has somebody on it',
      description: 'Count what is waiting and pass over an approach with nobody on it.',
      statement: `
<p>This level adds to the <code>Intersection</code> class:</p>
<pre><code>def arrive(self, direction: str) -> int
def waiting(self, direction: str) -> int</code></pre>
<ul>
  <li><code>arrive(direction)</code> records one vehicle joining that approach and returns how many are now on it.</li>
  <li><code>waiting(direction)</code> returns how many are on that approach.</li>
</ul>

<h3>Choosing who is next</h3>
<ul>
  <li>When a slot ends, the junction passes over any approach with nobody on it and gives the green to the next one in the list that has somebody.</li>
  <li>If nobody is on any approach, the order runs exactly as it did before. This is what keeps a junction nobody has arrived at behaving the way level 1 says it does.</li>
  <li>A booked emergency still wins. It is served whether anybody is on that approach or not, and the skipping only decides what happens when nothing is booked.</li>
</ul>

<h3>Clearing the queue</h3>
<ul>
  <li>One vehicle leaves the approach that holds the green on each tick, so a green of three ticks clears at most three.</li>
  <li>Nothing leaves during a yellow, and nothing leaves an approach that is red.</li>
  <li>A count never falls below zero. A green with nobody on it simply serves nobody.</li>
</ul>
`,
    },
    {
      level: 4,
      title: 'The crossing',
      goal: 'A slot that belongs to no approach at all',
      description: 'Insert an all red phase for pedestrians, then resume.',
      statement: `
<p>This level adds to the <code>Intersection</code> class:</p>
<pre><code>def press(self) -> int
def walk(self) -> bool</code></pre>
<ul>
  <li><code>press()</code> asks for a crossing and returns the tick it will open on.</li>
  <li><code>walk()</code> returns whether the crossing is open right now.</li>
</ul>

<h3>The crossing phase</h3>
<ul>
  <li>A press does not interrupt anything. The crossing opens once the slot that is running has finished, green and yellow both.</li>
  <li>The crossing stays open for <code>green_ticks</code> ticks, the same span an approach gets.</li>
  <li>While it is open every approach reads <code>'red'</code> and <code>green()</code> returns <code>'-'</code>. The phase belongs to no approach, so <code>tick()</code> reports it as <code>'- walk'</code>.</li>
  <li>Pressing again while the crossing is open changes nothing and returns the current tick.</li>
  <li>When it closes, the order carries on and chooses the next approach the way it otherwise would.</li>
</ul>

<h3>Two things waiting at once</h3>
<ul>
  <li>A booked emergency and a pressed crossing can both be waiting. The crossing runs first, since it was the running slot that ended, and the booked approach takes the green after it.</li>
</ul>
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
