import type { Problem, TestCase } from '../types'
import referencePython from './traffic-light-intersection.reference.py?raw'
import runnerPython from './traffic-light-intersection.runner.py?raw'
import starterPython from './traffic-light-intersection.starter.py?raw'

const description = `
<p>Design a road junction that gives each approach the green in turn. Time moves in ticks, and at most one direction may hold the green at any tick.</p>

<p>Implement the <code>Intersection</code> class:</p>
<pre><code>Intersection(green_ticks: int, yellow_ticks: int, directions: list[str])
def tick(self) -> str
def light(self, direction: str) -> str
def green(self) -> str
def lights(self) -> list[str]
def elapsed(self) -> int
def cycles(self) -> int
def reset(self) -> int</code></pre>
<ul>
  <li><code>Intersection(green_ticks, yellow_ticks, directions)</code> builds a junction whose approaches take the green in the order given. The clock starts at zero, with the first direction already green.</li>
  <li><code>tick(self)</code> advances the clock one tick and returns the phase that tick lands on.</li>
  <li><code>light(direction)</code> returns <code>'green'</code>, <code>'yellow'</code> or <code>'red'</code> for that approach.</li>
  <li><code>green()</code> returns the direction holding the green, or <code>'-'</code> when none is.</li>
  <li><code>lights()</code> returns one entry per approach, in the order the junction was built with.</li>
  <li><code>elapsed()</code> returns how many ticks have passed since the clock last started.</li>
  <li><code>cycles()</code> returns how many complete turns of every approach have finished.</li>
  <li><code>reset()</code> puts the clock back to zero and returns the tick count it dropped. The timings and the running order are unchanged.</li>
</ul>

<h3>The cycle</h3>
<ul>
  <li>One approach holds the junction for <code>green_ticks</code> on green, then <code>yellow_ticks</code> on yellow. The next approach in the list takes over, and after the last one the order begins again.</li>
  <li>Every other approach reads <code>'red'</code> for that whole span, yellow included.</li>
  <li>Nobody holds the green during a yellow, so <code>green()</code> returns <code>'-'</code> there while <code>lights()</code> still shows the yellow.</li>
  <li>A <code>yellow_ticks</code> of <code>0</code> is allowed. The junction then steps straight from one green to the next and no approach ever reads yellow.</li>
  <li>A full cycle is <code>len(directions) * (green_ticks + yellow_ticks)</code> ticks long. The clock does not stop or wrap; only the phase repeats.</li>
</ul>

<h3>Validation</h3>
<ul>
  <li>No directions at all: <code>ValueError('there must be at least one direction')</code>.</li>
  <li>The same direction twice: <code>ValueError('directions must not repeat')</code>.</li>
  <li>A <code>green_ticks</code> below <code>1</code>: <code>ValueError('green ticks must be at least 1')</code>.</li>
  <li>A <code>yellow_ticks</code> below <code>0</code>: <code>ValueError('yellow ticks must be at least 0')</code>.</li>
  <li>A timing that is not a whole number: <code>ValueError('green ticks must be a whole number')</code> and <code>ValueError('yellow ticks must be a whole number')</code>.</li>
  <li>An approach the junction does not have, on <code>light</code>: <code>ValueError('unknown direction')</code>.</li>
</ul>

<h3>Output format</h3>
<pre><code>tick and lights entry -> f'{direction} {colour}'</code></pre>
<ul>
  <li>An approach on green is <code>'north green'</code>. Direction names are opaque strings, compared exactly and never parsed.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li>Ticks are whole numbers. There is no wall clock in this problem and nothing runs in the background.</li>
  <li>A junction of one direction is allowed, and it simply keeps handing the green back to that direction.</li>
  <li>The clock is monotonic between resets. Nothing moves it but <code>tick</code>.</li>
</ul>
`

export const trafficLightIntersection: Problem = {
  slug: 'traffic-light-intersection',
  title: 'Traffic Light Intersection',
  difficulty: 'Easy',
  category: 'classic',
  group: 'state',
  topics: ['Modelling', 'State machine', 'Derived state', 'Invariants'],
  oopFocus: [
    'Hold one source of truth and read every answer off it',
    'Make the rule that must never break impossible to break',
    'Keep the phase out of the objects the phase is about',
  ],
  summary:
    'Model a junction that hands the green round in turn, where two crossing directions can never be green at once.',
  description,
  levels: [],
  hints: [
    'Store the tick count and nothing else about the phase. Every question asked here can be answered from that one number and the timings.',
    'A direction holds the junction for green plus yellow ticks together, so that sum is the length of one slot and the whole schedule is built from it.',
    'Divide the clock by the slot length to find whose turn it is, and take the remainder to find how far into their turn they are.',
    'Yellow is just the tail of a slot. If the remainder is below the green count it is green, otherwise it is yellow.',
    'Giving each light its own colour field is the version that breaks. Two fields can disagree, and the first time they do, two crossing directions are green together.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Can two directions ever be green together?</strong> Ask, and then say no out loud. It is the one rule the whole design exists to protect, and naming it early is what justifies every decision after.</li>
  <li><strong>Is there a real clock?</strong> Say ticks, not seconds. A junction driven by a timer thread cannot be tested and cannot be reasoned about; one driven by <code>tick()</code> can be both.</li>
  <li><strong>What happens during yellow?</strong> Worth pinning down. Nobody holds the green, but the approach going amber is not red either, so <code>green()</code> and <code>lights()</code> disagree on purpose.</li>
  <li><strong>Fixed order or demand driven?</strong> Fixed here. Saying so is what keeps the first version small, and it sets up the sensor follow up rather than trying to answer it now.</li>
  <li><strong>Does the junction know about cars?</strong> No. Keeping traffic out of the model is what makes the whole thing eight short methods.</li>
</ul>

<h3>What kind of problem is this</h3>
<ul>
  <li>Modelling under a safety rule. There is barely any algorithm; the entire question is where the phase lives, and whether a reader can convince themselves the unsafe state is unreachable.</li>
  <li>The natural first design is a <code>TrafficLight</code> per approach, each with its own colour and its own countdown. It works on the first test and it is the wrong answer, because the safety rule now depends on several objects agreeing.</li>
  <li>An interviewer is listening for you to move the phase up to the junction, which is the only thing in a position to enforce a rule about all of the approaches at once.</li>
</ul>

<h3>Derive the phase, do not store it</h3>
<pre><code>position = self._elapsed % self._period
holder = self._directions[position // self._span]
within = position % self._span
return holder, self.GREEN if within &lt; self._green_ticks else self.YELLOW</code></pre>
<ul>
  <li>One counter, and everything else is arithmetic on it. There is no second field to fall out of step, so the safety rule is not enforced anywhere: it simply cannot be expressed.</li>
  <li><code>_span</code> is one approach's whole turn, green plus yellow. <code>_period</code> is a full lap. Naming both is what stops the same two expressions being rebuilt in four methods.</li>
  <li><code>tick()</code> becomes one increment. Nothing cascades, nothing is notified, and there is no order of updates to get wrong.</li>
  <li>The cost is that the schedule has to be regular. The moment a sensor can cut a green short, the clock stops being the whole truth and real state comes back. That is the honest limit of this design and it is worth saying before the interviewer does.</li>
</ul>

<h3>Why a light per approach goes wrong</h3>
<ul>
  <li>Four lights each holding a colour is sixteen possible combinations for a four way junction, and only a handful are safe. The type permits every one of them.</li>
  <li>Every unsafe combination then has to be prevented by discipline: whoever turns one light green must remember to turn another red, in that order, on every path.</li>
  <li>Deriving from a counter cuts the reachable set down to exactly the legal phases. Making the illegal state unrepresentable beats checking for it, and this is the smallest problem where that difference is obvious.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>tick</code>, <code>green</code>, <code>elapsed</code>, <code>cycles</code>: O(1). None of them looks at the approaches.</li>
  <li><code>light</code>: O(d) in the number of directions as written, because it checks membership in a list. A set or a dict of positions makes it O(1) and is worth mentioning once a junction gets large, which it never does.</li>
  <li><code>lights</code>: O(d), since it reports every approach.</li>
  <li>Memory is O(d), and it does not grow with time. A design that logged each phase change would grow without bound for no gain.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>A colour field on each approach, kept in step by hand, which is how two crossing greens happen.</li>
  <li>Counting down to the next change instead of counting up from the start, which makes <code>elapsed</code> and <code>cycles</code> impossible to answer and <code>reset</code> awkward.</li>
  <li>Treating yellow as a kind of green, so <code>green()</code> keeps naming an approach that is already clearing.</li>
  <li>Off by one at the wrap, so the last approach and the first are both green for a tick.</li>
  <li>Dividing by a span that can be zero, which a <code>green_ticks</code> of <code>0</code> would allow if the constructor did not refuse it.</li>
  <li>Rebuilding <code>green_ticks + yellow_ticks</code> inline in every method, so a later change to the schedule has four places to miss.</li>
</ul>

<h3>Follow ups the interviewer will reach for</h3>
<ul>
  <li><strong>A sensor that extends or skips a green.</strong> The big one, and the one that breaks this design honestly: the phase stops being a function of the clock, so the counter has to become a real state machine with a next-change time. Say what you would keep, which is the junction owning the phase.</li>
  <li><strong>A pedestrian crossing.</strong> An all-red phase belongs in the cycle as a slot with no holder, which the current model has no way to express and a state machine does.</li>
  <li><strong>An emergency vehicle preempting the cycle.</strong> Everything goes to yellow then red, one approach goes green, and the cycle resumes. This is where a <code>Phase</code> object starts earning its place.</li>
  <li><strong>Two junctions in a green wave.</strong> Coordination means an offset per junction, which the clock based model actually handles well: shift the elapsed count.</li>
  <li><strong>Turn arrows.</strong> An approach stops being one light, and the safety rule becomes a table of which movements may run together rather than one direction at a time.</li>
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
