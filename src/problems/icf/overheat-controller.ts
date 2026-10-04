import type { Problem, TestCase } from '../types'
import referencePython from './overheat-controller.reference.py?raw'
import runnerPython from './overheat-controller.runner.py?raw'
import starterPython from './overheat-controller.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Build an overheat controller for a processor with several cores. The cores
share one passive cooling budget. Each call to <code>tick</code> advances a
thermal simulation. The requirements come in four levels. All four levels use
the same class and the same methods. Each level changes the work inside a
tick.</p>

<p>Implement the following class:</p>

<pre><code>class Controller:
    def __init__(self, passive_capacity: float, active_capacity: float, core_ids: list[str])</code></pre>

<p>Level 1 lists its methods. No later level adds a method.</p>

<p class="note">Levels 1 to 3 are the core. Level 4 is stretch: interviewers
usually only talk it through. Code it afterwards for extra practice.</p>

<h3>Constructor</h3>
<ul>
  <li><code>passive_capacity</code> is the passive cooling budget in watts. All cores share it.</li>
  <li><code>active_capacity</code> is a cooling capacity in watts that each core has for itself.</li>
  <li><code>core_ids</code> lists the cores. Every result that covers several cores lists them in this order.</li>
</ul>

<h3>Starting state</h3>
<ul>
  <li>Every core starts at <code>20.0</code> degrees with a load of <code>0.0</code> watts.</li>
  <li>Every core starts with status <code>"idle"</code>.</li>
  <li><code>20.0</code> degrees is also the lowest temperature a core can have.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li>Timestamps, loads, capacities and temperatures are <code>float</code>s.</li>
  <li>Loads and capacities are <code>0.0</code> or more.</li>
  <li>Timestamps passed to <code>tick</code> never decrease.</li>
  <li>Every <code>core_id</code> passed to a method is one of <code>core_ids</code>.</li>
  <li>Core ids are non-empty strings without spaces.</li>
</ul>
`

const source = `
<p>This follows the four level format of the 90 minute CodeSignal assessment,
where clearing levels 1 and 2 plus part of level 3 is a typical pass.</p>
`

export const overheatController: Problem = {
  slug: 'overheat-prevention-controller',
  title: 'Overheat Prevention Controller',
  difficulty: 'Hard',
  budgetMinutes: 55,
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
  source,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: "Passive cooling",
      goal: "Demand, allocation and the temperature floor",
      description: "Model cores and split one shared cooling budget between them.",
      statement: `
<h3>Objective</h3>
<p>Split the passive cooling budget between the cores and update each core's
temperature on every tick.</p>

<p>This level adds:</p>

<pre><code>class Controller:
    def set_core_load(self, timestamp: float, core_id: str, load: float) -&gt; None
    def tick(self, timestamp: float) -&gt; list[str]
    def get_core_temperature(self, core_id: str) -&gt; float
    def get_core_status(self, core_id: str) -&gt; str</code></pre>

<p><code>active_capacity</code> is not used at this level.</p>

<h3>Passive cooling</h3>
<ul>
  <li>Each core demands <code>load + 2.0</code> watts of passive cooling.</li>
  <li>Let <code>total</code> be the sum of every core's demand.</li>
  <li>If <code>total &lt;= passive_capacity</code>, each core is allocated its full demand.</li>
  <li>Otherwise each core is allocated <code>passive_capacity * demand / total</code>.</li>
</ul>

<h3>Heat</h3>
<pre><code>net_heat    = load - allocated
rate        = 0.02 * net_heat                      # degrees per second
temperature = max(20.0, temperature + rate * dt)</code></pre>

<h3>One tick</h3>
<ol>
  <li>Let <code>dt</code> be <code>timestamp</code> minus the timestamp of the previous tick. The first tick measures from <code>0.0</code>. If <code>dt &gt; 0</code>, update every core's temperature with the heat rule. Use the loads the cores had before this tick.</li>
  <li>Apply pending loads: each core with a pending load takes it as its new load. Then clear all pending loads.</li>
  <li>Report status changes, as described under <code>tick</code>.</li>
</ol>

<h3>Controller.set_core_load(timestamp, core_id, load)</h3>
<p>Store <code>load</code> as the core's pending load and return
<code>None</code>.</p>
<p>Requirements:</p>
<ul>
  <li>The load takes effect at the next tick, in step 2.</li>
  <li>A second call for the same core before the next tick replaces the first.</li>
  <li><code>timestamp</code> is not used.</li>
</ul>

<h3>Controller.tick(timestamp)</h3>
<p>Run one tick and return the status changes.</p>
<p>Requirements:</p>
<ul>
  <li>Each entry is the string <code>f"{core_id}={status}"</code>.</li>
  <li>A core is listed when its status differs from the status last listed for it. For a core that has never been listed, compare with <code>"idle"</code>.</li>
  <li>Entries follow the order of <code>core_ids</code>.</li>
  <li>If no status changed, return <code>[]</code>.</li>
</ul>

<h3>Controller.get_core_temperature(core_id) and Controller.get_core_status(core_id)</h3>
<ul>
  <li><code>get_core_temperature</code> returns the core's current temperature in degrees.</li>
  <li><code>get_core_status</code> returns the core's current status. At this level every core stays <code>"idle"</code>, so <code>tick</code> always returns <code>[]</code>.</li>
</ul>

<h3>Important</h3>
<p>The tests print every <code>tick</code> result, every status, and every
temperature rounded to 3 decimal places.</p>
<p>A load set before a tick does not heat the core during that tick. The
temperature update in step 1 runs before the load is applied in step 2. Two
ticks at the same timestamp leave every temperature unchanged.</p>

<h3>Example</h3>
<pre><code>controller = Controller(60.0, 40.0, ["c1", "c2"])

controller.set_core_load(0.0, "c1", 40.0)    # None
controller.set_core_load(0.0, "c2", 20.0)    # None
controller.tick(0.0)                         # []
controller.tick(400.0)                       # []
controller.get_core_temperature("c1")        # 25.0
controller.get_core_temperature("c2")        # 20.0
controller.get_core_status("c1")             # "idle"</code></pre>
<p>Total demand is <code>42 + 22 = 64</code>, above <code>60</code>. c1 gets
<code>60 * 42 / 64 = 39.375</code> watts, a rate of <code>0.0125</code>
degrees per second, and gains <code>5.0</code> degrees over 400 seconds. c2 is
held at the floor.</p>
`,
    },
    {
      level: 2,
      minutes: 25,
      title: "Active cooling and vibration",
      goal: "The iterative engagement loop",
      description: "Some cores switch on their own cooling, which degrades the shared budget.",
      statement: `
<h3>Objective</h3>
<p>Turn on active cooling for cores that run hot. Active cooling shrinks the
shared passive budget.</p>

<p>This level adds no methods.</p>

<h3>Status</h3>
<p>A core with active cooling on has status <code>"cooling"</code>. Otherwise
its status is <code>"idle"</code>.</p>

<h3>Vibration penalty</h3>
<ul>
  <li>Let <code>k</code> be the number of cores with active cooling on. The penalty in percent is the sum of <code>10 / F(i)</code> for <code>i</code> from 1 to <code>k</code>, where <code>F</code> is the sequence 1, 2, 3, 5, 8, 13 and so on (each term is the sum of the two before it).</li>
  <li><code>k = 0</code> gives <code>0</code>. <code>k = 1</code> gives <code>10</code>. <code>k = 2</code> gives <code>15</code>. <code>k = 3</code> gives <code>18.333...</code>.</li>
  <li>The effective passive capacity is <code>max(0.0, passive_capacity * (1.0 - penalty / 100.0))</code>.</li>
  <li>The passive split from level 1 uses the effective passive capacity in place of <code>passive_capacity</code>.</li>
</ul>

<h3>Heat</h3>
<pre><code>net_heat = load - allocated - (active_capacity if active cooling is on else 0.0)</code></pre>
<p>The temperature update in step 1 uses the cores whose active cooling was
turned on in the previous tick, both for <code>k</code> and for
<code>net_heat</code>.</p>

<h3>Choosing active cooling</h3>
<p>This is a new step, after pending loads are applied and before status
changes are reported.</p>
<ol>
  <li>Turn active cooling off for every core. Start with an empty set of chosen cores.</li>
  <li>Compute the passive allocation with <code>k</code> equal to the number of chosen cores.</li>
  <li>Walk the cores in <code>core_ids</code> order, skipping the chosen ones. The first core whose temperature is above <code>60.0</code>, or whose rate <code>0.02 * (load - allocated)</code> is above <code>0.5</code>, is chosen. Go back to step 2.</li>
  <li>When no core is chosen in step 3, turn active cooling on for every chosen core.</li>
</ol>

<h3>One tick</h3>
<ol>
  <li>Update temperatures.</li>
  <li>Apply pending loads.</li>
  <li>Choose active cooling.</li>
  <li>Report status changes.</li>
</ol>

<h3>Important</h3>
<p>The tests print every <code>tick</code> result, every status, and every
temperature rounded to 3 decimal places.</p>
<p>Each chosen core raises the penalty and shrinks every other core's
allocation. The allocation has to be recomputed after every choice, because a
core below the threshold at first can rise above it.</p>

<h3>Example</h3>
<pre><code>controller = Controller(545.0, 60.0, ["coreA", "coreB", "coreC"])

controller.set_core_load(100.0, "coreA", 350.0)    # None
controller.set_core_load(100.0, "coreB", 200.0)    # None
controller.set_core_load(100.0, "coreC", 50.0)     # None
controller.tick(100.0)                             # ["coreA=cooling", "coreB=cooling"]
controller.get_core_status("coreA")                # "cooling"
controller.get_core_status("coreB")                # "cooling"
controller.get_core_status("coreC")                # "idle"</code></pre>
<p>With no core chosen, coreA's rate is <code>0.669</code> and coreB's is
<code>0.367</code>. coreA is chosen. With the 10 percent penalty, coreB's rate
rises to <code>0.73</code> and it is chosen too. With 15 percent, coreC's rate
is <code>0.205</code>.</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: "Thermal shutdown",
      goal: "Trip cores that reach 80 degrees",
      description: "Overheated cores drop out, and they still consume part of the budget.",
      statement: `
<h3>Objective</h3>
<p>Shut down a core that reaches <code>80.0</code> degrees.</p>

<p>This level adds no methods.</p>

<h3>Shutdown</h3>
<ul>
  <li>After the temperature update, every running core with a temperature of <code>80.0</code> or more shuts down.</li>
  <li>A core that shuts down gets a load of <code>0.0</code> and its active cooling is turned off.</li>
  <li>The status of a shut down core is <code>"shutdown"</code>.</li>
  <li>A shut down core stays shut down. A pending load for a shut down core is discarded when pending loads are applied.</li>
  <li>A shut down core still demands <code>2.0</code> watts of passive cooling and still counts in the total demand.</li>
  <li>A shut down core still follows the heat rule, with its load of <code>0.0</code>.</li>
  <li>A shut down core is never chosen for active cooling.</li>
</ul>

<h3>One tick</h3>
<ol>
  <li>Update temperatures.</li>
  <li>Shut down overheated cores.</li>
  <li>Apply pending loads.</li>
  <li>Choose active cooling.</li>
  <li>Report status changes.</li>
</ol>

<h3>Important</h3>
<p>The tests print every <code>tick</code> result, every status, and every
temperature rounded to 3 decimal places.</p>
<p>A shut down core keeps its <code>2.0</code> watt demand. Dropping it from
the total gives every other core a larger share than it should get.</p>

<h3>Example</h3>
<pre><code>controller = Controller(545.0, 60.0, ["coreA", "coreB", "coreC"])

controller.set_core_load(100.0, "coreA", 350.0)    # None
controller.set_core_load(100.0, "coreB", 200.0)    # None
controller.set_core_load(100.0, "coreC", 50.0)     # None
controller.tick(100.0)                             # ["coreA=cooling", "coreB=cooling"]
controller.tick(250.0)                             # ["coreA=shutdown", "coreB=idle"]
controller.get_core_status("coreA")                # "shutdown"
controller.get_core_temperature("coreA")           # 82.752</code></pre>
<p>coreA heats from <code>20.0</code> to <code>82.752</code> between 100 and
250 and shuts down. With coreA's load gone, coreB no longer needs active
cooling.</p>
`,
    },
    {
      level: 4,
      minutes: 15,
      stretch: true,
      title: "Restart",
      goal: "Bring a shut down core back to work",
      description: "A cooled down core can pick up work again.",
      statement: `
<h3>Objective</h3>
<p>Restart a shut down core when it receives a new load after cooling below
<code>50.0</code> degrees.</p>

<p>This level adds no methods.</p>

<h3>Restart</h3>
<p>This replaces the level 3 rule that discards every pending load for a shut
down core.</p>
<ul>
  <li>When pending loads are applied, a shut down core with a pending load restarts if its temperature is below <code>50.0</code>. It is no longer shut down, and it takes the pending load.</li>
  <li>If its temperature is <code>50.0</code> or more, the pending load is discarded and the core stays shut down.</li>
  <li>The temperature compared is the one after this tick's temperature update.</li>
  <li>A restarted core takes part in choosing active cooling in the same tick.</li>
  <li>A running core with a pending load takes it, as before.</li>
</ul>

<h3>One tick</h3>
<ol>
  <li>Update temperatures.</li>
  <li>Shut down overheated cores.</li>
  <li>Apply pending loads, restarting shut down cores where allowed.</li>
  <li>Choose active cooling.</li>
  <li>Report status changes.</li>
</ol>

<h3>Important</h3>
<p>The tests print every <code>tick</code> result, every status, and every
temperature rounded to 3 decimal places.</p>
<p>A core only restarts when a pending load arrives. A shut down core that
cools below <code>50.0</code> with no pending load stays shut down.</p>

<h3>Example</h3>
<pre><code>controller = Controller(545.0, 60.0, ["coreA", "coreB", "coreC"])

controller.set_core_load(100.0, "coreA", 350.0)     # None
controller.set_core_load(100.0, "coreB", 200.0)     # None
controller.set_core_load(100.0, "coreC", 50.0)      # None
controller.tick(100.0)                              # ["coreA=cooling", "coreB=cooling"]
controller.tick(250.0)                              # ["coreA=shutdown", "coreB=idle"]
controller.set_core_load(1099.0, "coreA", 350.0)    # None
controller.tick(1100.0)                             # ["coreA=cooling", "coreB=cooling"]</code></pre>
<p>By 1100 coreA has cooled to <code>48.752</code>. It restarts with a load of
<code>350.0</code>, and the same cores are chosen for active cooling as at
100.</p>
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
