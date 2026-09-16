import type { Problem, TestCase } from '../types'
import referencePython from './parking-lot.reference.py?raw'
import runnerPython from './parking-lot.runner.py?raw'
import starterPython from './parking-lot.starter.py?raw'

const description = `
<p>Design a parking lot with three spot sizes. A vehicle takes any spot of its own size or larger, and never a smaller one.</p>

<p>Implement the <code>ParkingLot</code> class:</p>
<pre><code>ParkingLot(small: int, medium: int, large: int)
def park(self, plate: str, size: str) -> str
def leave(self, plate: str, hours: int) -> str
def find(self, plate: str) -> str
def available(self, vehicle_size: str) -> int
def occupancy(self) -> str</code></pre>
<ul>
  <li><code>ParkingLot(small, medium, large)</code> builds that many spots of each size. Any of the three may be <code>0</code>.</li>
  <li><code>park(plate, size)</code> returns the label of the spot it parked in. It returns <code>'full'</code> when no spot fits, and <code>'already parked'</code> when that plate is already in the lot.</li>
  <li><code>leave(plate, hours)</code> frees the spot and returns the label and the fee separated by one space, such as <code>'M2 20'</code>. It returns <code>'not found'</code> when that plate is not in the lot.</li>
  <li><code>find(plate)</code> returns the label of the spot that vehicle occupies, or <code>'not found'</code>.</li>
  <li><code>available(vehicle_size)</code> returns how many free spots a vehicle of that size could use, counting the larger sizes as well.</li>
  <li><code>occupancy()</code> returns <code>'S 1/2 M 0/2 L 1/1'</code>: all three groups, always in that order, even when a group has no spots at all.</li>
</ul>

<h3>Sizes and labels</h3>
<ul>
  <li>A size is <code>'small'</code>, <code>'medium'</code> or <code>'large'</code>, ordered smallest first.</li>
  <li>A spot label is the capitalised first letter of its size plus a 1 based index within that size: <code>'S1'</code>, <code>'M2'</code>, <code>'L1'</code>.</li>
</ul>

<h3>Pricing</h3>
<ul>
  <li>The rate comes from the size of the spot, not the size of the vehicle: <code>5</code> per hour for small, <code>10</code> for medium, <code>20</code> for large.</li>
  <li>Hours are billed at a minimum of <code>1</code>, so <code>0</code> hours still costs one hour.</li>
</ul>

<h3>Output format</h3>
<pre><code>park      -> f'{label}'
          -> 'full' or 'already parked'
leave     -> f'{label} {fee}'      # 'M2 20'
          -> 'not found'
find      -> f'{label}' or 'not found'
occupancy -> f'S {used}/{total} M {used}/{total} L {used}/{total}'</code></pre>

<h3>Constraints</h3>
<ul>
  <li>Plates, sizes and labels are <code>str</code>. Hours, fees and counts are <code>int</code>, so a fee is <code>20</code> and never <code>20.0</code>.</li>
  <li>No method raises, and no method returns <code>None</code>. Every failure has a string for it.</li>
</ul>
`

export const parkingLot: Problem = {
  slug: 'parking-lot',
  title: 'Multi Size Parking Lot',
  difficulty: 'Medium',
  budgetMinutes: 35,
  category: 'classic',
  group: 'modelling',
  topics: ['Modelling', 'Resource allocation', 'Billing'],
  oopFocus: [
    'Turn every noun in the spec into a class',
    'Put behaviour next to the data it uses',
    'Avoid a single coordinator class that does everything',
  ],
  summary:
    'Design a three size parking lot with a smallest fitting spot rule, plate lookup and hourly billing.',
  description,
  levels: [],
  hints: [
    'Every noun in the spec wants to be a class. A spot, a group of same size spots, and the lot are three different things.',
    'Let the spot answer whether it is free and whether it fits a given vehicle size. The lot does not need those details.',
    'Keep a dict from plate to spot. Without it every lookup turns into a scan of the whole lot.',
    'On departure read the size off the spot rather than storing the vehicle size. The rate table is keyed by spot.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Can a vehicle take a larger spot?</strong> Yes, any spot of its own size or larger, never a smaller one.</li>
  <li><strong>Which spot do we pick when several fit?</strong> The smallest that fits, then the lowest index. Ask, because first free is a different and worse policy.</li>
  <li><strong>Are we billing by the vehicle or by the spot?</strong> By the spot. This is the detail the question is built around.</li>
  <li><strong>Can the same plate park twice?</strong> No, and the answer is a specific string rather than an exception.</li>
  <li><strong>How are partial hours billed?</strong> Minimum one hour, even for zero.</li>
  <li><strong>Does available count larger spots too?</strong> Yes, it counts everything the vehicle could actually use.</li>
</ul>

<h3>What kind of problem is this</h3>
<ul>
  <li>There is no algorithm here. It is a pure modelling question, and everyone can make it work. What separates answers is whether the code reads like the problem statement.</li>
  <li>The instruction that does the work is simple: every noun in the spec wants to be a class, and every behaviour belongs next to the data it uses.</li>
  <li>No named pattern is required, which is itself worth saying. Reaching for one here is over engineering, and interviewers notice that too.</li>
</ul>

<h3>Entities and who owns what</h3>
<table>
  <tr><th>Class</th><th>Owns</th><th>Answers</th></tr>
  <tr><td>Spot</td><td>a label, a size, the plate currently in it</td><td>am I free, do I fit this size</td></tr>
  <tr><td>Level (a size group)</td><td>the spots of one size</td><td>have I got a free spot, how many are left</td></tr>
  <tr><td>ParkingLot</td><td>the groups, a plate to spot index, the rate table</td><td>where should this vehicle go, who is parked where, what does it cost</td></tr>
</table>
<p>If you find yourself writing nested loops over individual spots inside ParkingLot, the two lower classes are missing.</p>

<h3>The thinking process, in order</h3>
<ol>
  <li>Underline the nouns: lot, spot, size, vehicle, plate, fee. Each is a class or a field, and deciding which is the exercise.</li>
  <li>Give the spot the two questions only it can answer, am I free and do I fit.</li>
  <li>Order the sizes once, small then medium then large, and express the fitting rule as a position in that order.</li>
  <li>Add the plate to spot index before writing find, because without it every lookup is a scan.</li>
  <li>Put the rate on the spot size, not on the vehicle, and read it off the spot at departure.</li>
  <li>Write occupancy last. It is a formatting concern and it should not shape the model.</li>
</ol>

<h3>The code that carries the idea</h3>
<pre><code>def _choose_spot(self, vehicle_size):
    for size in SIZES:                       # small, medium, large
        if RANK[size] &lt; RANK[vehicle_size]:
            continue                         # too small, skip the whole group
        spot = self._levels[size].first_free()
        if spot is not None:
            return spot
    return None

def leave(self, plate, hours):
    spot = self._parked.pop(plate, None)
    if spot is None:
        return 'not found'
    fee = HOURLY_RATE[spot.size] * max(1, int(hours))   # priced by the spot
    spot.release()
    return '%s %d' % (spot.label, fee)</code></pre>
<ul>
  <li>Walking the sizes in order and taking the first free spot expresses smallest fitting spot directly, with no sorting at all.</li>
  <li><code>RANK</code> turns the fitting rule into one comparison, and the same table answers both park and available.</li>
  <li>On departure the rate is read from the spot the vehicle actually used, which is why the vehicle size never has to be stored anywhere.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>park</code>: O(n) in the reference, because first_free scans a group. Keeping a free list per group makes it O(g) in the number of size groups, which is three.</li>
  <li><code>find</code> and <code>leave</code>: O(1) through the plate index.</li>
  <li><code>available</code> and <code>occupancy</code>: O(n), since free_count recounts. A maintained counter per group makes both O(g).</li>
  <li>Memory: O(n) spots plus O(k) index entries for the vehicles currently parked.</li>
  <li>At interview scale the scan is fine. Say that you know where the counter would go, and that you left it out until the size justified it.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Charging by vehicle size instead of spot size.</li>
  <li>Forgetting to release the spot on departure, so the lot fills up for no reason.</li>
  <li>Letting the same plate park twice, which desynchronises the index from reality.</li>
  <li>Counting free spots only in the matching size group and missing every larger one.</li>
  <li>Billing zero hours as zero instead of applying the one hour minimum.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Multiple floors.</strong> The group abstraction already generalises. If your spots are a flat list, this question hurts.</li>
  <li><strong>Reservations.</strong> A spot now has a state beyond free and taken, which pushes it toward a small state machine.</li>
  <li><strong>Pricing rules.</strong> Weekend rates, day maximums and season tickets are Strategy over the fee calculation, not more branches in leave.</li>
  <li><strong>Concurrency.</strong> Two cars racing for the last spot is the classic follow-up. Ask whether allocation is a single writer or needs compare-and-set.</li>
  <li><strong>Very large lots.</strong> Finding the first free spot per group in constant time means a free list or a heap per group, not a scan.</li>
</ul>
`,
  classMap: {
    nodes: [
      {
        name: 'ParkingLot',
        owns: [
          'the three size groups',
          'plate to spot index',
          'the rate table'
        ],
        answers: [
          'where should this vehicle go',
          'what does it cost'
        ]
      },
      {
        name: 'Level',
        owns: [
          'the spots of one size'
        ],
        answers: [
          'have I got a free spot',
          'how many are left'
        ]
      },
      {
        name: 'Spot',
        owns: [
          'its label and size',
          'the plate currently in it'
        ],
        answers: [
          'am I free',
          'do I fit this size'
        ]
      }
    ],
    edges: [
      {
        from: 'ParkingLot',
        to: 'Level',
        label: 'owns 3'
      },
      {
        from: 'Level',
        to: 'Spot',
        label: 'owns n'
      },
      {
        from: 'ParkingLot',
        to: 'Spot',
        label: 'indexes by plate'
      }
    ],
    flows: {
      park: [
        'ParkingLot',
        'Level',
        'Spot'
      ],
      leave: [
        'ParkingLot',
        'Spot'
      ],
      find: [
        'ParkingLot',
        'Spot'
      ],
      available: [
        'ParkingLot',
        'Level'
      ]
    }
  },
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./parking-lot.tests.json').then((module) => module.default as TestCase[]),
}
