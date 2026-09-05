import type { Problem, TestCase } from '../types'
import cases from './overheat-controller.tests.json'
import referencePython from './overheat-controller.reference.py?raw'
import runnerPython from './overheat-controller.runner.py?raw'
import starterPython from './overheat-controller.starter.py?raw'

const description = `
<p>You are building an overheat prevention controller for a multi core processor. It manages one shared passive cooling budget across every core.</p>

<h3>Starting state</h3>
<ul>
  <li>Construction takes the passive cooling capacity in watts, the active cooling capacity per core in watts, and a list of core ids.</li>
  <li>Every core starts at 20.0 degrees and can never fall below that floor.</li>
  <li>Every core starts running, with load 0.0, active cooling off, and status <code>idle</code>.</li>
</ul>

<h3>Interface to implement</h3>
<pre><code>class Controller:
    def __init__(self, passive_capacity, active_capacity, core_ids)
    def set_core_load(self, timestamp, core_id, load)   # queues a pending load
    def tick(self, timestamp) -> list[str]              # status changes
    def get_core_temperature(self, core_id) -> float
    def get_core_status(self, core_id) -> str</code></pre>

<h3>What a tick does</h3>
<ol>
  <li>Advance the thermal state over <code>dt = timestamp - last_timestamp</code>.</li>
  <li>Apply any pending loads, then clear them.</li>
  <li>Return a list of <code>core_id=status</code> strings for cores whose status differs from the last reported one, in the original core order.</li>
</ol>
<p>Every core starts with a reported status of <code>idle</code>, so a tick only lists cores whose status actually moved. Later levels insert more work into this sequence and the description will say exactly where.</p>

`

export const overheatController: Problem = {
  slug: 'overheat-prevention-controller',
  title: 'Overheat Prevention Controller',
  difficulty: 'Hard',
  category: 'icf',
  topics: ['Simulation', 'State machine', 'Resource allocation'],
  oopFocus: [
    'Split responsibility between core and controller',
    'Encapsulate state that changes over time',
    'Keep the tick order stable as rules pile up',
  ],
  summary:
    'A multi core thermal simulation with shared passive cooling, active cooling that carries a vibration penalty, thermal shutdown and restart.',
  description,
  levels: [
    {
      level: 1,
      title: "Passive cooling",
      goal: "Demand, allocation and the temperature floor",
      description: "Model cores and split one shared cooling budget between them.",
      statement: `
<h4>Passive demand</h4>
<ul>
  <li>Every core demands <code>load + 2.0</code> watts.</li>
  <li>If total demand fits inside the passive capacity, every core gets exactly what it asked for.</li>
  <li>Otherwise the capacity is split proportionally: a core receives the capacity times its own demand divided by the total demand.</li>
</ul>

<h4>Heat</h4>
<pre><code>net_heat = load - passive_allocated
dT/dt    = 0.02 * net_heat   (degrees per second)</code></pre>
<p>Apply that rate across the tick interval, then clamp at the 20.0 degree floor.</p>

<h4>Queries</h4>
<p><code>get_core_temperature</code> returns the current temperature. <code>get_core_status</code> returns the status, which at this level is always <code>idle</code>.</p>
<p>Level 1 tests keep every load low enough that nothing else is needed yet.</p>
`,
    },
    {
      level: 2,
      title: "Active cooling and vibration",
      goal: "The iterative engagement loop",
      description: "Some cores switch on their own cooling, which degrades the shared budget.",
      statement: `
<p class="note">No new methods this level. What changes is what happens inside a tick.</p>
<h4>Vibration penalty</h4>
<p>Active cooling vibrates the chassis and degrades passive cooling. With k cores actively cooled, the penalty percentage is the sum of 10 divided by the i-th Fibonacci number, for i from 1 to k. The sequence used here is 1, 2, 3, 5, 8 and onward.</p>
<pre><code>k = 1  ->  10%
k = 2  ->  10% + 5% = 15%
k = 3  ->  15% + 3.333...% = 18.333...%</code></pre>
<p>Effective passive capacity becomes <code>max(0.0, passive_capacity * (1.0 - penalty / 100))</code>, and the proportional split from level 1 now runs against that reduced number.</p>

<h4>Net heat with cooling</h4>
<pre><code>net_heat = load - passive_allocated - (active_capacity if actively cooled else 0)</code></pre>

<h4>Which cores engage</h4>
<p>Walk the running cores repeatedly. A core engages active cooling when its temperature is above 60.0 degrees, or when its predicted rate of change under the current candidate set is above 0.5 degrees per second.</p>
<p>Every core that engages raises the penalty and changes the allocation, so recompute and keep looping until nothing new crosses a threshold. Start from an empty set on every tick.</p>
<p>This selection is a new step in the tick, running after pending loads are applied. A core with cooling engaged reports status <code>cooling</code>.</p>
`,
    },
    {
      level: 3,
      title: "Thermal shutdown",
      goal: "Trip cores that reach 80 degrees",
      description: "Overheated cores drop out, and they still consume part of the budget.",
      statement: `
<p class="note">No new methods this level. What changes is what happens inside a tick.</p>
<p>A running core that reaches 80.0 degrees shuts down immediately: mark it shut down, set its load to 0.0, turn its active cooling off. Its status becomes <code>shutdown</code>.</p>
<p>This check is a new step in the tick, placed after the thermal advance and before pending loads are applied.</p>
<p>A shut down core is excluded from the active cooling selection, but it still demands its 2.0 watts of passive cooling, so it keeps affecting everyone else's share.</p>
`,
    },
    {
      level: 4,
      title: "Restart",
      goal: "Bring a shut down core back to work",
      description: "A cooled down core can pick up work again.",
      statement: `
<p class="note">No new methods this level. What changes is what happens inside a tick.</p>
<p>A shut down core with a pending load restarts if the temperature observed at the pending load step is strictly below 50.0 degrees. It stops being shut down and takes the new load.</p>
<p>If it is still at or above 50.0 degrees, the pending load is dropped and the core stays down.</p>
<p>A running core with a pending load simply takes the new load, as before.</p>
`,
    },
  ],
  hints: [
    'Let the core class own its temperature, load, shutdown flag and cooling flag. The controller coordinates and never reaches into those fields directly.',
    'Pull the effective capacity and the allocation into their own methods. The active cooling loop calls both of them many times per tick.',
    'The engagement loop must start from an empty set on every tick, not carry over the previous tick set.',
    'Keep the last reported status inside the core. Then reporting is just walking the cores and asking each one whether anything changed.',
    'Shut down cores stay in the demand table with 2.0 watts. Missing that skews the split for every other core.',
  ],
  editorial: `
<p>The fragile part of this problem is not the arithmetic, it is the responsibility boundary. Put everything in one class and by level 3 you have a hundred line tick method that nobody can safely change.</p>
<h3>How to split it</h3>
<ul>
  <li><strong>Core</strong> owns temperature, load, the shutdown flag, the cooling flag, the pending load and the last reported status. It knows how to trip itself, drift its own temperature, and say whether its status changed.</li>
  <li><strong>Controller</strong> only coordinates. It computes effective capacity, splits the budget, runs the engagement loop, and calls the five tick steps in order.</li>
</ul>
<h3>Why the engagement loop has to loop</h3>
<p>Turning one core on raises the vibration penalty, which shrinks passive capacity, which means every remaining core gets less and may now cross the 0.5 degree per second line. That is a chain reaction. Engaging exactly one core per pass and recomputing everything keeps the result stable and independent of iteration order.</p>
<h3>Common traps</h3>
<ul>
  <li>Forgetting that a shut down core still demands 2.0 watts. Every number after that is off.</li>
  <li>Applying pending loads before the overheat check. The five step order is not a suggestion.</li>
  <li>Carrying the active cooling set over from the previous tick instead of recomputing it.</li>
  <li>Using greater than or equal for the restart threshold. The spec says strictly below 50.0.</li>
</ul>
<p>In the reference solution the tick method is five lines calling five steps. That is the design target of the problem.</p>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
