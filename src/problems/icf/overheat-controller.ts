import type { Problem, TestCase } from '../types'
import referencePython from './overheat-controller.reference.py?raw'
import runnerPython from './overheat-controller.runner.py?raw'
import starterPython from './overheat-controller.starter.py?raw'

const description = `
<p>Design an overheat prevention controller for a multi-core processor. One passive cooling budget is shared across every core, and each core has its own active cooler.</p>
<p>Implement the <code>Controller</code> class:</p>
<ul>
  <li><code>Controller(passive_capacity, active_capacity, core_ids)</code> takes the shared passive cooling capacity in watts, the active cooling capacity available to each core in watts, and the core ids. The order of <code>core_ids</code> is the order every report uses.</li>
  <li><code>set_core_load(timestamp, core_id, load)</code> queues a new load in watts for that core and returns nothing. The value is a load in watts, not a percentage.</li>
  <li><code>tick(timestamp)</code> advances the simulation and returns one entry per core whose status changed, shaped <code>f'{core_id}={status}'</code>, so a core <code>'c0'</code> that became <code>'cooling'</code> reports <code>'c0=cooling'</code>. No change returns <code>[]</code>.</li>
  <li><code>get_core_temperature(core_id)</code> returns the core temperature in degrees.</li>
  <li><code>get_core_status(core_id)</code> returns the current status word, such as <code>'idle'</code>.</li>
</ul>
<p>All four levels use these five methods. No later level adds one. What each level changes is the work that happens inside a tick.</p>

<h3>Starting state</h3>
<ul>
  <li>Every core starts at <code>20.0</code> degrees, which is also a floor it can never fall below.</li>
  <li>Every core starts running, with load <code>0.0</code>, active cooling off, and status <code>'idle'</code>.</li>
</ul>

<h3>One tick</h3>
<ol>
  <li>Advance the thermal state over <code>dt = timestamp - last_timestamp</code>.</li>
  <li>Apply any pending loads, then clear them.</li>
  <li>Report the cores whose status differs from the one last reported for them, in <code>core_ids</code> order.</li>
</ol>
<p>Every core begins with a reported status of <code>'idle'</code>. Levels 2 to 4 each insert one more step into this sequence and say where it goes.</p>

<h3>Constraints</h3>
<ul>
  <li>Timestamps, loads, watts and temperatures are all <code>float</code>, so <code>20.0</code> rather than <code>20</code>. Temperatures are compared with a tolerance, not for exact equality.</li>
  <li>Core ids and statuses are <code>str</code>. A status is a plain string, never an enum member.</li>
</ul>
`

export const overheatController: Problem = {
  slug: 'overheat-prevention-controller',
  title: 'Overheat Prevention Controller',
  difficulty: 'Hard',
  budgetMinutes: 70,
  category: 'icf',
  group: 'simulation',
  topics: ['Simulation', 'State machine', 'Resource allocation'],
  oopFocus: [
    'Split responsibility between core and controller',
    'Encapsulate state that changes over time',
    'Keep the tick order stable as rules pile up',
  ],
  summary:
    'A multi-core thermal simulation with shared passive cooling, active cooling that carries a vibration penalty, thermal shutdown and restart.',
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
  <li>When the total demand fits inside the passive capacity, every core is allocated exactly what it demanded.</li>
  <li>Otherwise the capacity is split proportionally, so a core is allocated <code>capacity * own_demand / total_demand</code>.</li>
</ul>

<h4>Heat</h4>
<pre><code>net_heat = load - passive_allocated
dT/dt    = 0.02 * net_heat   # degrees per second</code></pre>
<p>Apply that rate across the tick interval, then clamp the result at the <code>20.0</code> degree floor.</p>

<h4>Queries</h4>
<ul>
  <li><code>get_core_temperature</code> returns the current temperature as a <code>float</code>.</li>
  <li><code>get_core_status</code> returns <code>'idle'</code>, <code>'cooling'</code> or <code>'shutdown'</code>. At this level it is always <code>'idle'</code>.</li>
  <li><code>set_core_load</code> returns nothing. It queues the load, and the load only lands on the next tick.</li>
</ul>
<p>Level 1 cases keep every load low enough that no core needs anything beyond passive cooling.</p>
`,
    },
    {
      level: 2,
      title: "Active cooling and vibration",
      goal: "The iterative engagement loop",
      description: "Some cores switch on their own cooling, which degrades the shared budget.",
      statement: `
<p class="note">This level adds no methods. What changes is the work inside a tick.</p>

<h4>Vibration penalty</h4>
<p>Active cooling vibrates the chassis and degrades passive cooling. With <code>k</code> cores actively cooled, the penalty percentage is the sum of <code>10 / fib(i)</code> for <code>i</code> from 1 to <code>k</code>, over the sequence 1, 2, 3, 5, 8 and onward.</p>
<pre><code>k = 1  ->  10%
k = 2  ->  10% + 5% = 15%
k = 3  ->  15% + 3.333...% = 18.333...%</code></pre>
<p>The effective passive capacity becomes <code>max(0.0, passive_capacity * (1.0 - penalty / 100))</code>, and the proportional split from level 1 now runs against that reduced number.</p>

<h4>Net heat with cooling</h4>
<pre><code>net_heat = load - passive_allocated - (active_capacity if actively cooled else 0)</code></pre>

<h4>Which cores engage</h4>
<p>A core engages active cooling when its temperature is above <code>60.0</code> degrees, or when its predicted rate of change under the current candidate set is above <code>0.5</code> degrees per second.</p>
<ul>
  <li>Every core that engages raises the penalty and changes the allocation, so walk the running cores repeatedly and recompute until no further core crosses a threshold.</li>
  <li>The candidate set starts empty on every tick.</li>
  <li>This selection is a new step in the tick, running after pending loads are applied.</li>
</ul>
<p>A core with cooling engaged reports status <code>'cooling'</code>.</p>
`,
    },
    {
      level: 3,
      title: "Thermal shutdown",
      goal: "Trip cores that reach 80 degrees",
      description: "Overheated cores drop out, and they still consume part of the budget.",
      statement: `
<p class="note">This level adds no methods. What changes is the work inside a tick.</p>
<p>A running core that reaches <code>80.0</code> degrees shuts down at once. It is marked shut down, its load is set to <code>0.0</code>, and its active cooling is turned off. Its status becomes <code>'shutdown'</code>.</p>
<p>This check is a new step in the tick, placed after the thermal advance and before pending loads are applied.</p>
<p>A shut down core is excluded from the active cooling selection. It still demands its <code>2.0</code> watts of passive cooling, so it keeps affecting every other core's share.</p>
`,
    },
    {
      level: 4,
      title: "Restart",
      goal: "Bring a shut down core back to work",
      description: "A cooled down core can pick up work again.",
      statement: `
<p class="note">This level adds no methods. What changes is the work inside a tick.</p>
<ul>
  <li>A shut down core with a pending load restarts when the temperature observed at the pending load step is strictly below <code>50.0</code> degrees. It stops being shut down and takes the new load.</li>
  <li>At <code>50.0</code> degrees or above, the pending load is dropped and the core stays shut down.</li>
  <li>A running core with a pending load takes the new load, as at every earlier level.</li>
</ul>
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
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What exactly is one tick?</strong> A fixed sequence of steps, and the order is the specification. Confirm the order before writing any of it.</li>
  <li><strong>Is a load applied immediately or at the next tick?</strong> Queued, then applied inside the tick. That delay is deliberate and it changes every result.</li>
  <li><strong>Does a shut down core still consume cooling?</strong> Yes, its 2 watt passive demand stays. This is the detail that makes shutdown affect everyone.</li>
  <li><strong>Is the active cooling selection a single pass?</strong> No, it is a fixed point loop, because every core that engages changes the allocation for the rest.</li>
  <li><strong>Does the selection carry over between ticks?</strong> No, it starts from an empty set every tick.</li>
  <li><strong>Which temperature does a restart check?</strong> The one observed at the pending load step, not at the start of the tick.</li>
</ul>

<h3>How to approach a multi-level assessment</h3>
<ul>
  <li>This is the hardest format in the set, because later levels do not add methods. They insert steps into a sequence you already wrote.</li>
  <li>So write the tick as a list of named private steps from the start, even when two of them are empty.</li>
  <li>Then each level is a new method plus one line in the tick, at the position the statement names.</li>
  <li>Read all four levels before choosing the step list. Doing that is the entire difference between a small change and a rewrite at level 3.</li>
</ul>

<h3>Entities and who owns what</h3>
<table>
  <tr><th>Class</th><th>Owns</th><th>Answers</th></tr>
  <tr><td>Core</td><td>temperature, load, shutdown flag, cooling flag, pending load, last reported status</td><td>what is my demand, drift me, has my status changed</td></tr>
  <tr><td>Controller</td><td>capacities, the cores, the core order, the last timestamp</td><td>how is the budget split, who cools, what changed this tick</td></tr>
</table>
<p>The reported status lives on the core, not in the controller. That is why the change report is a one line comprehension rather than a diff against a saved snapshot.</p>

<h3>The tick is the design</h3>
<ol>
  <li>Advance the thermal state over the elapsed time.</li>
  <li>Trip any running core that has reached the shutdown temperature.</li>
  <li>Apply pending loads, which is also where a restart is decided.</li>
  <li>Select which cores engage active cooling, from an empty set.</li>
  <li>Collect the cores whose status differs from what was last reported.</li>
</ol>
<p>Levels 2, 3 and 4 each insert exactly one of these steps. If your level 1 tick is a single method body, each insertion is surgery on working code.</p>

<h3>The code that carries the idea</h3>
<pre><code>def tick(self, timestamp):
    dt = float(timestamp) - self.last_timestamp
    self.last_timestamp = float(timestamp)
    if dt &gt; 0:
        self._advance(dt)          # level 1
    self._trip_overheated()        # level 3
    self._apply_pending()          # level 1, extended by level 4
    self._select_active_cooling()  # level 2
    return [line for line in (self.cores[c].report() for c in self.order) if line]


def _select_active_cooling(self):
    for cid in self.order:
        self.cores[cid].active_cooling = False     # every tick starts empty
    active_ids = set()
    while True:
        allocation = self._allocate(len(active_ids))   # penalty depends on the set
        engaged = self._next_to_engage(allocation, active_ids)
        if engaged is None:
            break                                   # fixed point reached
        active_ids.add(engaged)</code></pre>
<ul>
  <li>The tick body reads as the specification, which is what makes inserting a step safe.</li>
  <li>The cooling loop is the only genuinely subtle part. Engaging one core raises the vibration penalty, which lowers everyone's passive allocation, which can push another core over a threshold. One pass is not enough.</li>
  <li>Recomputing the allocation from the current candidate set on each iteration, rather than patching it, is what makes the loop converge to the same answer every time.</li>
</ul>

<h3>Where the physics lives</h3>
<ul>
  <li>Demand, drift and status are Core methods, because they are questions about one core.</li>
  <li>Allocation and the vibration penalty are Controller methods, because they are about the shared budget.</li>
  <li>The rate function needs both, so it takes an allocation and the active set as arguments rather than reaching into cores.</li>
  <li>Keeping that split is why the controller never touches a core's internals, and why the core never has to know how many other cores exist.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>_allocate</code>: O(c) in the cores.</li>
  <li><code>_select_active_cooling</code>: O(c^2) worst case, since each iteration adds at most one core and rescans. With realistic core counts that is nothing.</li>
  <li><code>tick</code>: O(c^2) dominated by the selection loop.</li>
  <li>Memory: O(c). Nothing accumulates across ticks except the last reported status per core.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Applying a pending load before the thermal advance, which shifts every temperature by one tick.</li>
  <li>Doing the active cooling selection in a single pass, which under counts the vibration penalty.</li>
  <li>Carrying the cooling set over from the previous tick instead of starting empty.</li>
  <li>Excluding a shut down core from the passive demand, which quietly hands everyone else more budget than they should get.</li>
  <li>Reporting every core's status every tick rather than only the ones that changed.</li>
  <li>Forgetting the 20 degree floor after the drift, which lets an idle cooled core go below ambient.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Convergence.</strong> Does the cooling loop always terminate? Yes, because the candidate set only grows and is bounded by the core count. Being able to argue that is the point.</li>
  <li><strong>Variable tick size.</strong> The drift is linear in dt, which is only accurate for small steps. A large jump needs sub stepping.</li>
  <li><strong>Fairness.</strong> Proportional allocation starves nobody but protects nobody either. A minimum guarantee per core changes the allocation into a constrained one.</li>
  <li><strong>Hysteresis.</strong> A core hovering at the threshold toggles cooling every tick. Real controllers use two thresholds, one to engage and a lower one to disengage.</li>
  <li><strong>Observability.</strong> The status change report is already an event stream. Extending it with the reason is a small change with large operational value.</li>
</ul>
`,
  classMap: {
    nodes: [
      {
        name: 'Controller',
        owns: [
          'the cores',
          'the last timestamp it saw'
        ],
        answers: [
          'which core takes this load',
          'what happens on this tick'
        ]
      },
      {
        name: 'Core',
        owns: [
          'its temperature and load',
          'its status',
          'the load queued behind a shutdown'
        ],
        answers: [
          'am I too hot to run',
          'what do I do on this tick'
        ]
      }
    ],
    edges: [
      {
        from: 'Controller',
        to: 'Core',
        label: 'owns n'
      }
    ],
    flows: {
      set_core_load: [
        'Controller',
        'Core'
      ],
      tick: [
        'Controller',
        'Core'
      ],
      get_core_status: [
        'Controller',
        'Core'
      ]
    }
  },
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./overheat-controller.tests.json').then((module) => module.default as TestCase[]),
}
