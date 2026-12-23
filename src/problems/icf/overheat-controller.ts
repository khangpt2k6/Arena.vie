import type { Problem } from '../types'
import { testsFrom } from '../tests'
import referencePython from './overheat-controller.reference.py?raw'
import runnerPython from './overheat-controller.runner.py?raw'
import starterPython from './overheat-controller.starter.py?raw'

const description = `
<h3>Your task</h3>
<p>Build <code>Controller(passive_capacity, active_capacity, core_ids)</code> to simulate processor temperatures. All cores share passive cooling; each core can also use its own active cooler in later levels.</p>
<h3>Starting state</h3>
<ul>
<li>Each core starts at 20.0 degrees, load 0.0 watts, and status <code>"idle"</code>. Temperature never falls below 20.0.</li>
<li>Times, loads, and capacities are floats. Loads and capacities are non-negative. Tick timestamps never decrease, and all core ids passed to methods exist.</li>
<li>Use core_ids order whenever returning several cores. Levels keep the same interface and add steps inside tick. Tests compare temperatures rounded to 3 decimals.</li>
</ul>
<pre><code>class Controller:
    def __init__(self, passive_capacity: float, active_capacity: float, core_ids: list[str])</code></pre>
<p>Each level builds on the earlier levels. Implement the public methods shown in the starter; helper classes and internal structure are your choice.</p>
<p class="note">Levels 1 to 3 are the core. Level 4 is a stretch level.</p>
`

const source = `
<p>This follows the four level format of the 90 minute CodeSignal assessment,
where clearing levels 1 and 2 plus part of level 3 is a typical pass.</p>
`

export const overheatController: Problem = {
  slug: 'overheat-prevention-controller',
  title: 'Overheat Prevention Controller',
  difficulty: 'Advanced',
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
<h3>Your task</h3>
<p>Share passive cooling between cores and update temperatures when tick is called. Ignore active_capacity for now.</p>
<pre><code>class Controller:
    def set_core_load(self, timestamp: float, core_id: str, load: float) -&gt; None
    def tick(self, timestamp: float) -&gt; list[str]
    def get_core_temperature(self, core_id: str) -&gt; float
    def get_core_status(self, core_id: str) -&gt; str</code></pre>
<h3>Cooling calculation</h3>
<ul>
<li>A core's demand is <code>load + 2.0</code>. If total demand fits the passive capacity, allocate each core its full demand. Otherwise allocate <code>passive_capacity * demand / total_demand</code>.</li>
<li>For elapsed time dt, compute <code>net_heat = load - allocated</code> and <code>temperature = max(20.0, temperature + 0.02 * net_heat * dt)</code>.</li>
</ul>
<h3>Methods and tick order</h3>
<ul>
<li><code>set_core_load(timestamp, core_id, load)</code>: store a pending load and return <code>None</code>. The timestamp is unused. Another pending load for that core replaces it.</li>
<li><code>tick(timestamp)</code>: first heat the cores using their old loads for the time since the previous tick (initially 0.0). Then apply and clear pending loads. Equal tick timestamps do not change temperatures.</li>
<li>Return only status changes, as <code>"core_id=status"</code> in core order, compared with the last reported status (initially idle). Every core stays idle at this level, so tick returns <code>[]</code>.</li>
<li><code>get_core_temperature(core_id)</code> returns its temperature as a float; <code>get_core_status(core_id)</code> returns its status string.</li>
</ul>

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
<h3>Your task</h3>
<p>Choose active coolers after applying pending loads. Active cooling helps its core but reduces the passive cooling shared by everyone.</p>
<h3>Penalty and heat</h3>
<ul>
<li>With k active coolers, the percentage penalty is <code>sum(10 / F(i), i=1..k)</code>, using F = 1, 2, 3, 5, 8, 13, ... . For k of 0, 1, and 2, the penalty is 0%, 10%, and 15%.</li>
<li>Use <code>max(0.0, passive_capacity * (1 - penalty / 100))</code> for the passive allocation. For an active core, subtract active_capacity as well: <code>net_heat = load - allocated - active_capacity</code>. Other cores use load minus allocated.</li>
<li>The temperature update uses the active coolers selected on the previous tick. A core is <code>"cooling"</code> when its cooler is on, otherwise <code>"idle"</code>.</li>
</ul>
<h3>Choose coolers in this order</h3>
<ul>
<li>After heating and applying pending loads, start with no coolers chosen. Recompute passive allocation using the number currently chosen.</li>
<li>Scan core_ids from the beginning, skipping chosen cores. Choose the first with temperature above 60.0 or <code>0.02 * (load - allocated) &gt; 0.5</code>. Recompute allocation and restart the scan.</li>
<li>Stop when no more cores qualify and turn on exactly the chosen coolers. Then return status changes. Recomputing matters because each extra cooler reduces everyone's passive allocation.</li>
</ul>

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
<h3>Your task</h3>
<p>Shut down a running core when its updated temperature reaches 80.0 degrees.</p>
<h3>Tick order and shutdown</h3>
<ul>
<li>Run these steps: update temperatures, shut down overheated cores, apply pending loads, choose active coolers, report status changes.</li>
<li>Shutdown sets load to 0.0, turns off active cooling, and gives status <code>"shutdown"</code>. A shut-down core stays shut down in this level and discards pending loads.</li>
<li>It still participates in passive allocation with demand 2.0 and continues to cool using the heat rule. It can never be chosen for active cooling.</li>
</ul>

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
<h3>Your task</h3>
<p>Stretch: a cool enough shut-down core may restart when it receives a pending load.</p>
<h3>Restart rule</h3>
<ul>
<li>Keep the level 3 tick order. During the pending-load step, restart a shut-down core only if it has a pending load and its temperature after this tick's heating is below 50.0.</li>
<li>On restart, apply the pending load and include the core in active-cooling selection during the same tick. At 50.0 or above, discard the pending load and keep it shut down.</li>
<li>Cooling below 50.0 alone does not restart a core: a pending load is required. Running cores apply pending loads as before.</li>
</ul>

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
  loadTests: testsFrom('overheat-controller'),
}
