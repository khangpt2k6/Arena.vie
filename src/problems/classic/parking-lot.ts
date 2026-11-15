import type { Problem, TestCase } from '../types'
import referencePython from './parking-lot.reference.py?raw'
import runnerPython from './parking-lot.runner.py?raw'
import starterPython from './parking-lot.starter.py?raw'

const description = `
<h3>The idea</h3>
<p>A parking lot has spots in three sizes. A vehicle can park in a spot of its
own size or bigger, never smaller. When it leaves, it pays by the hour. You
build the lot.</p>

<p>This problem has two parts, like the real interview. Part 1 is the basic
lot. Part 2 is the follow-up the interviewer asks next, and it opens once
Part 1 passes.</p>

<pre><code>class ParkingLot:
    def __init__(self, small, medium, large)
    def park(self, plate, size) -&gt; str
    def leave(self, plate, hours) -&gt; str
    def find(self, plate) -&gt; str
    def available(self, vehicle_size) -&gt; int
    def occupancy(self) -&gt; str</code></pre>

<h3>Sizes and labels</h3>
<ul>
  <li>A size is <code>"small"</code>, <code>"medium"</code> or
  <code>"large"</code>, from smallest to largest. Vehicles and spots use the
  same three words.</li>
  <li>A spot <strong>fits</strong> a vehicle when the spot is the same size or
  bigger. A small vehicle fits all three sizes. A medium vehicle fits medium
  and large. A large vehicle fits large only.</li>
  <li>A spot's <strong>label</strong> is the first letter of its size in
  capitals, then its number within that size, counting from 1:
  <code>"S1"</code>, <code>"S2"</code>, <code>"M1"</code>, <code>"L1"</code>.</li>
</ul>

<h3>Prices</h3>
<ul>
  <li>The rate per hour comes from the <strong>spot</strong>, not the vehicle:
  small <code>5</code>, medium <code>10</code>, large <code>20</code>.</li>
  <li>The fee is <code>rate * max(1, hours)</code>. Parking for 0 hours is
  billed as 1 hour.</li>
  <li>So a small vehicle in a medium spot for 2 hours pays <code>20</code>.</li>
</ul>

<h3>Rules for every part</h3>
<ul>
  <li><code>plate</code> is a non-empty string with no spaces.</li>
  <li><code>size</code> and <code>vehicle_size</code> are always one of the three size words.</li>
  <li><code>hours</code> is an integer, 0 or more.</li>
  <li>No method raises or returns <code>None</code>. Each failure returns its
  own string. Fees and counts are integers: <code>20</code>, never <code>20.0</code>.</li>
  <li>The tests check what every call returns. Labels, fees and the occupancy
  line must match the formats exactly.</li>
</ul>
`

export const parkingLot: Problem = {
  slug: 'parking-lot',
  title: 'Multi Size Parking Lot',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['morganstanley', 'servicenow'],
  category: 'classic',
  group: 'modelling',
  topics: ['Modelling', 'Resource allocation', 'Billing'],
  oopFocus: [
    'Turn every noun in the spec into a class',
    'Put behaviour next to the data it uses',
    'Avoid a single coordinator class that does everything',
  ],
  summary:
    'Design a three size parking lot with a smallest fitting spot rule and hourly billing, then let it grow floor by floor.',
  description,
  source: `
<p>Morgan Stanley: a Hong Kong Technology Analyst candidate was asked to design
a parking lot in November 2024 (Glassdoor), with advice to learn design for
banking and trading systems. No US Technology Summer Analyst report from
2024 to 2026 has an object oriented design question, so treat this as a
stretch for the US Superday.</p>
<p>ServiceNow: an on campus Associate Software Engineer round asked for a
parking lot design, with every class and design pattern explained
(<a href="https://www.geeksforgeeks.org/interview-experiences/servicenow-interview-experience-on-campus-for-associate-software-engineer-2/" target="_blank" rel="noreferrer">GeeksforGeeks</a>,
August 2020). ServiceNow interns in Santa Clara (March 2026) and Seattle
(August 2026) got a low level design question where they expected LeetCode,
so a small class design like this one is worth having ready.</p>
`,
  levels: [
    {
      level: 1,
      minutes: 25,
      title: 'Park, leave and find',
      goal: 'park, leave, find, available and occupancy',
      description: 'Put each vehicle in the smallest spot that fits, bill it, and report what is free.',
      statement: `
<h3>Part 1: park, leave and find</h3>
<p>Build the lot.</p>

<h3>ParkingLot(small, medium, large)</h3>
<p>Build that many spots of each size. Any count can be <code>0</code>. Each
count is at most <code>400</code>.</p>

<h3>park(plate, size)</h3>
<p>Park the vehicle and return the label of the spot it took.</p>
<ul>
  <li>Take the smallest fitting size that has a free spot. A small vehicle
  takes a small spot if one is free, else a medium one, else a large one.</li>
  <li>Inside that size, take the free spot with the lowest number. A spot freed
  by <code>leave</code> is reused before a higher number.</li>
  <li>No fitting spot is free: return <code>"full"</code>.</li>
  <li>The plate is already parked: return <code>"already parked"</code> and
  change nothing, whatever <code>size</code> is passed.</li>
</ul>

<h3>leave(plate, hours)</h3>
<p>Free the vehicle's spot. Return its label and the fee with one space
between, for example <code>"M2 20"</code>.</p>
<ul>
  <li>The fee uses the rate of the spot the vehicle was in.</li>
  <li>The plate is not parked: return <code>"not found"</code>.</li>
  <li>After leaving, the same plate can park again.</li>
</ul>

<h3>find(plate)</h3>
<p>Return the label of the vehicle's spot, or <code>"not found"</code>.</p>

<h3>available(vehicle_size)</h3>
<p>Return how many free spots fit a vehicle of that size, bigger sizes
included. With 2 small, 1 medium and 1 large spot all free,
<code>available("small")</code> is <code>4</code>,
<code>available("medium")</code> is <code>2</code> and
<code>available("large")</code> is <code>1</code>.</p>

<h3>occupancy()</h3>
<p>Return the used and total spots of each size as one line:
<code>"S &lt;used&gt;/&lt;total&gt; M &lt;used&gt;/&lt;total&gt; L &lt;used&gt;/&lt;total&gt;"</code>,
for example <code>"S 1/2 M 0/2 L 1/1"</code>.</p>
<ul>
  <li>All three groups are always there, in the order S, M, L. A size with no
  spots shows <code>0/0</code>.</li>
</ul>

<h3>Example</h3>
<pre><code>lot = ParkingLot(1, 1, 1)
lot.park("51A", "small")   # "S1"
lot.find("51A")            # "S1"
lot.available("small")     # 2
lot.occupancy()            # "S 1/1 M 0/1 L 0/1"
lot.leave("51A", 3)        # "S1 15"</code></pre>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'More floors',
      goal: 'add_floor, and fill the lowest floor first',
      description: 'The follow-up: one more method that lets the lot grow, and a rule for which floor to use.',
      statement: `
<h3>Part 2: more floors</h3>
<p>The interviewer's follow-up: "The lot is getting a second floor, and maybe
more later. Let it grow one floor at a time."</p>

<pre><code>    def add_floor(self, small, medium, large) -&gt; int</code></pre>

<h3>What changes</h3>
<ul>
  <li>The spots from the constructor are floor 1.
  <code>add_floor(small, medium, large)</code> builds a new floor on top, with
  that many spots of each size. It returns the new floor's number: 2 for the
  first call, then 3, and so on.</li>
  <li>Spot numbers keep counting across floors, and each size counts on its
  own. If floor 1 has small spots S1 and S2, the small spots on floor 2 start
  at S3.</li>
  <li><code>park</code> fills the lowest floor first. It tries every fitting
  size on floor 1, smallest first, before it looks at floor 2. So a small
  vehicle takes M1 on floor 1 before S3 on floor 2.</li>
  <li>Inside one floor the Part 1 rule still holds: smallest fitting size, then
  the lowest number.</li>
  <li><code>available</code> and <code>occupancy</code> count every floor.
  <code>occupancy</code> is still one line for the whole lot.</li>
  <li><code>leave</code> and <code>find</code> do not change, and prices do not
  depend on the floor.</li>
  <li>The lot has at most 10 floors. Each new floor has 0 to 400 spots of each size.</li>
</ul>

<h3>Why this is harder</h3>
<p>The quick Part 1 lot keeps one list of spots per size and walks the sizes
from small to large. If you add floor 2's spots to the end of those lists, a
small vehicle skips the free medium spot on floor 1 and takes a small spot on
floor 2. The search now goes floor by floor first, then size by size, so each
floor needs its own spots.</p>

<h3>Example</h3>
<pre><code>lot = ParkingLot(1, 1, 0)
lot.add_floor(1, 0, 1)    # 2
lot.park("A", "small")    # "S1", floor 1
lot.park("B", "small")    # "M1", floor 1 still has a spot that fits
lot.park("C", "small")    # "S2", floor 1 is full for it, so floor 2
lot.park("D", "large")    # "L1", on floor 2
lot.find("C")             # "S2"
lot.available("small")    # 0
lot.occupancy()           # "S 2/2 M 1/1 L 1/1"
lot.leave("B", 2)         # "M1 20"</code></pre>
`,
    },
  ],
  hints: [
    'Every noun in the spec wants to be a class. A spot and the lot are different things, and a group of spots is a third.',
    'Let the spot answer whether it is free. The lot asks the spot, it does not reach into its fields.',
    'Keep a dict from plate to spot. Without it every find and leave scans the whole lot.',
    'On leave, read the rate off the spot, not the vehicle. The price table is keyed by spot size.',
    'Part 2: give each floor its own spots, grouped by size. Then park walks the floors in order and asks each one for its smallest fitting free spot.',
    'Part 2: label numbers keep counting across floors, so the lot, not the floor, has to remember how many spots of each size it has made so far.',
  ],
  editorial: `
<h3>Part 1: every noun is a class</h3>
<p>There is no algorithm here. It is a modelling question, and almost everyone
can make it work. What separates answers is whether the code reads like the
problem statement. The rule that does the work: every noun in the spec wants
to be a class, and every behaviour belongs next to the data it uses.</p>

<table>
  <tr><th>Class</th><th>Owns</th><th>Answers</th></tr>
  <tr><td>Spot</td><td>a label, a size, the plate in it</td><td>am I free</td></tr>
  <tr><td>Floor</td><td>its spots, grouped by size, in label order</td><td>what is my smallest fitting free spot, how many are used</td></tr>
  <tr><td>ParkingLot</td><td>the floors, a plate to spot index</td><td>where should this vehicle go, who is parked where, what does it cost</td></tr>
</table>
<p>In Part 1 the lot has one group of spots, so a separate <code>Floor</code>
class can look like extra work. It keeps the search for a spot out of
<code>ParkingLot</code>, and it is the piece Part 2 builds on.</p>

<pre><code>def leave(self, plate, hours):
    spot = self._parked.pop(plate, None)
    if spot is None:
        return "not found"
    fee = HOURLY_RATE[spot.size] * max(1, int(hours))   # priced by the spot
    spot.release()
    return "%s %d" % (spot.label, fee)</code></pre>

<ul>
  <li>Walking the sizes in order, small to large, and taking the first free
  spot that fits is "smallest fitting spot" with no sorting at all.</li>
  <li>The rate is read from the spot the vehicle actually used, so the vehicle
  size never has to be stored.</li>
  <li>The plate index makes <code>find</code> and <code>leave</code> O(1).
  <code>park</code> scans a size group, which is fine at 400 spots.</li>
  <li>Common traps: charging by vehicle size, forgetting to release the spot,
  letting a plate park twice, counting only the matching size in
  <code>available</code>, and billing 0 hours as 0.</li>
</ul>

<h3>Part 2: search floor by floor</h3>
<p>The follow-up changes the order of the search. Part 1 asked "which size?"
and then "which spot?". Part 2 asks "which floor?" first. If the spots of all
floors share one list per size, that order is impossible to express, which is
why each floor gets its own spots.</p>

<pre><code>def add_floor(self, small, medium, large):
    counts = {"small": small, "medium": medium, "large": large}
    spots = {size: self._new_spots(size, counts[size]) for size in SIZES}
    self._floors.append(Floor(spots))
    return len(self._floors)

def _choose_spot(self, vehicle_size):
    for floor in self._floors:                  # lowest floor first
        spot = floor.first_free(vehicle_size)   # smallest fitting size on it
        if spot is not None:
            return spot
    return None</code></pre>

<ul>
  <li><code>Floor.first_free</code> is exactly the Part 1 search. The lot only
  adds one loop around it.</li>
  <li>The constructor just calls <code>add_floor</code>, so floor 1 is built
  the same way as every other floor.</li>
  <li>Label numbers count across floors, so the counter of spots made so far
  lives on the lot. A floor cannot know how many S spots the floors below it have.</li>
  <li><code>available</code> and <code>occupancy</code> add up the answers of
  each floor. <code>leave</code> and <code>find</code> never change, because the
  plate index points straight at the spot, whatever floor it is on.</li>
  <li><code>park</code> is now O(floors times spots per floor) in the worst case.
  A free list per floor and size would make it O(floors).</li>
</ul>

<h3>What else they might ask</h3>
<ul>
  <li><strong>Reservations.</strong> A spot now has a state beyond free and
  taken, which pushes it toward a small state machine.</li>
  <li><strong>Pricing rules.</strong> Weekend rates, a daily maximum and season
  tickets are a Strategy for the fee, not more branches in <code>leave</code>.</li>
  <li><strong>Concurrency.</strong> Two vehicles racing for the last spot. Ask
  whether one writer hands out spots, or each park needs a compare and set.</li>
  <li><strong>Very large lots.</strong> Finding the first free spot in O(1)
  means a free list or a heap per size, not a scan.</li>
</ul>
`,
  classMap: {
    nodes: [
      {
        name: 'ParkingLot',
        owns: ['the floors, lowest first', 'plate to spot index', 'how many spots of each size exist'],
        answers: ['which floor should this vehicle use', 'what does it cost'],
      },
      {
        name: 'Floor',
        owns: ['its spots, grouped by size'],
        answers: ['what is my smallest fitting free spot', 'how many are used'],
      },
      {
        name: 'Spot',
        owns: ['its label and size', 'the plate currently in it'],
        answers: ['am I free'],
      },
    ],
    edges: [
      { from: 'ParkingLot', to: 'Floor', label: 'owns n' },
      { from: 'Floor', to: 'Spot', label: 'owns n' },
      { from: 'ParkingLot', to: 'Spot', label: 'indexes by plate' },
    ],
    flows: {
      park: ['ParkingLot', 'Floor', 'Spot'],
      leave: ['ParkingLot', 'Spot'],
      find: ['ParkingLot', 'Spot'],
      available: ['ParkingLot', 'Floor'],
      occupancy: ['ParkingLot', 'Floor'],
      add_floor: ['ParkingLot', 'Floor'],
    },
  },
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./parking-lot.tests.json').then((module) => module.default as TestCase[]),
}
