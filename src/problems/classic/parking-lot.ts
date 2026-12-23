import type { Problem } from '../types'
import { testsFrom } from '../tests'
import referencePython from './parking-lot.reference.py?raw'
import runnerPython from './parking-lot.runner.py?raw'
import starterPython from './parking-lot.starter.py?raw'

const description = `
<h3>Your task</h3>
<p>Build <code>ParkingLot(small, medium, large)</code>. Assign a fitting parking spot, remember which vehicle uses it, and charge a fee when it leaves. The follow-up adds more floors.</p>
<h3>Sizes and prices</h3>
<ul>
<li>Sizes are small, medium, and large. A vehicle fits its own size or a larger spot. Labels are S1, S2, M1, L1, and so on, numbered separately for each size.</li>
<li>Hourly rates belong to spots: small costs 5, medium 10, large 20. Charge <code>rate * max(1, hours)</code>, so 0 hours still costs one hour.</li>
<li>Counts are integers from 0 to 400 per size per floor. Sizes are always valid, plates are non-empty tokens, and hours are non-negative integers.</li>
</ul>
<h3>Two common checks</h3>
<ul>
<li>Reject parking the same plate twice. Handle a plate that is not currently parked when looking it up or asking it to leave.</li>
<li>Other than those checks, focus on allocation and which class owns each spot. Methods return the strings and integers below; no exceptions are needed.</li>
</ul>
<pre><code>class ParkingLot:
    def __init__(self, small, medium, large)
    def park(self, plate, size) -&gt; str
    def leave(self, plate, hours) -&gt; str
    def find(self, plate) -&gt; str
    def available(self, vehicle_size) -&gt; int
    def occupancy(self) -&gt; str</code></pre>
<p>Part 1 is the main exercise. Part 2 is one follow-up using the same objects. Explain which class owns each piece of state as you code.</p>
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
<h3>Your task</h3>
<p>Start with one floor and implement parking, departure, and occupancy reports.</p>
<h3>Methods</h3>
<ul>
<li><code>park(plate, size)</code>: return the label of the smallest fitting free spot. Within that size, choose the lowest number, including spots freed earlier. Return <code>"already parked"</code> for a duplicate plate, or <code>"full"</code> when no fitting spot is free.</li>
<li><code>leave(plate, hours)</code>: free the spot and return <code>"LABEL FEE"</code>, such as <code>"M2 20"</code>. Use the spot's hourly rate. Return <code>"not found"</code> if the plate is absent. A plate may park again after leaving.</li>
<li><code>find(plate)</code>: return its spot label, or <code>"not found"</code>.</li>
<li><code>available(vehicle_size)</code>: count all free spots that fit, including larger sizes. For 2 small, 1 medium, and 1 large free spots, the small count is 4.</li>
<li><code>occupancy()</code>: return <code>"S used/total M used/total L used/total"</code>, for example <code>"S 1/2 M 0/1 L 1/1"</code>. Include all sizes, even 0/0. Counts and fees are integers.</li>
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
<h3>Your task</h3>
<p>Follow-up: add floors while preserving the earlier methods. The constructor's spots belong to floor 1.</p>
<h3>add_floor(small, medium, large)</h3>
<ul>
<li>Add a floor above the existing ones and return its number: 2, then 3, and so on. There are at most 10 floors.</li>
<li>Continue spot numbering across floors for each size. If floor 1 has S1 and S2, floor 2's small spots start at S3.</li>
</ul>
<h3>Updated allocation rule</h3>
<ul>
<li>Search lower floors first. On each floor, search fitting sizes from smallest to largest and then spots by number.</li>
<li>A small vehicle therefore takes a free medium spot on floor 1 before a small spot on floor 2.</li>
<li>Available and occupancy include all floors. Find, leave, labels, and prices keep their earlier behavior.</li>
</ul>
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

<h3>Optional discussion after the exercise</h3>
<p>These are conversation topics only; no extra implementation is required.</p>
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
  loadTests: testsFrom('parking-lot'),
}
