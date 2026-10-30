import type { Problem, TestCase } from '../types'
import referencePython from './parking-lot.reference.py?raw'
import runnerPython from './parking-lot.runner.py?raw'
import starterPython from './parking-lot.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>A parking lot has spots of three sizes. A vehicle parks in a spot of its own
size or larger, never a smaller one. It pays by the hour when it leaves.</p>

<p>Implement the following class:</p>

<pre><code>class ParkingLot:
    def __init__(self, small, medium, large)
    def park(self, plate, size) -&gt; str
    def leave(self, plate, hours) -&gt; str
    def find(self, plate) -&gt; str
    def available(self, vehicle_size) -&gt; int
    def occupancy(self) -&gt; str</code></pre>

<h3>Sizes and labels</h3>
<p>A size is <code>"small"</code>, <code>"medium"</code> or
<code>"large"</code>, ordered from smallest to largest. The same three strings
are used for vehicles and for spots.</p>
<p><code>ParkingLot(small, medium, large)</code> builds that many spots of each
size. Any of the three counts can be <code>0</code>.</p>
<p>A <strong>spot label</strong> is the uppercase first letter of the spot's size
followed by its 1-based index within that size: <code>"S1"</code>,
<code>"S2"</code>, <code>"M1"</code>, <code>"L1"</code>.</p>
<p>A spot <strong>fits</strong> a vehicle when the spot's size is the same as
the vehicle's size or larger:</p>
<ul>
  <li>A small vehicle fits small, medium and large spots.</li>
  <li>A medium vehicle fits medium and large spots.</li>
  <li>A large vehicle fits large spots only.</li>
</ul>

<h3>Pricing</h3>
<p>The hourly rate comes from the size of the spot, not the size of the
vehicle:</p>
<ul>
  <li>small spot: <code>5</code> per hour</li>
  <li>medium spot: <code>10</code> per hour</li>
  <li>large spot: <code>20</code> per hour</li>
</ul>
<p>The fee is <code>rate * max(1, hours)</code>. Parking for <code>0</code>
hours is billed as <code>1</code> hour.</p>

<h3>ParkingLot.park(plate, size)</h3>
<p>Park the vehicle and return the label of the spot it took.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>plate</code> is already parked in the lot, return <code>"already parked"</code> and change nothing. This applies whatever <code>size</code> is passed.</li>
  <li>Choose the smallest spot size that fits the vehicle and has a free spot. A small vehicle takes a small spot if one is free, otherwise a medium spot, otherwise a large spot.</li>
  <li>Within that size, take the free spot with the lowest index. A spot freed by <code>leave</code> is reused before a higher index spot.</li>
  <li>If no fitting spot is free, return <code>"full"</code>.</li>
</ul>

<h3>ParkingLot.leave(plate, hours)</h3>
<p>Remove the vehicle, free its spot and return the label and the fee
separated by one space, for example <code>"M2 20"</code>.</p>
<p>Requirements:</p>
<ul>
  <li>The fee uses the rate of the spot the vehicle was parked in.</li>
  <li>If <code>plate</code> is not parked in the lot, return <code>"not found"</code>.</li>
  <li>After leaving, the same plate can park again.</li>
</ul>

<h3>ParkingLot.find(plate)</h3>
<p>Return the label of the spot the vehicle occupies, or
<code>"not found"</code> if <code>plate</code> is not parked in the lot.</p>

<h3>ParkingLot.available(vehicle_size)</h3>
<p>Return the number of free spots that fit a vehicle of
<code>vehicle_size</code>, counting the larger sizes too.</p>
<p>For example, with 2 small, 1 medium and 1 large spot all free,
<code>available("small")</code> is <code>4</code>,
<code>available("medium")</code> is <code>2</code> and
<code>available("large")</code> is <code>1</code>.</p>

<h3>ParkingLot.occupancy()</h3>
<p>Return the used and total spots of each size in the form
<code>"S &lt;used&gt;/&lt;total&gt; M &lt;used&gt;/&lt;total&gt; L &lt;used&gt;/&lt;total&gt;"</code>,
for example <code>"S 1/2 M 0/2 L 1/1"</code>.</p>
<p>Requirements:</p>
<ul>
  <li>All three groups are always printed, in the order S, M, L.</li>
  <li>A size with no spots is printed as <code>0/0</code>.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>small</code>, <code>medium</code> and <code>large</code> are ints from <code>0</code> to <code>400</code>.</li>
  <li><code>size</code> and <code>vehicle_size</code> are always one of the three size strings.</li>
  <li><code>hours</code> is an int, <code>0</code> or more.</li>
  <li><code>plate</code> is a non-empty string with no spaces.</li>
</ul>

<h3>Important</h3>
<ul>
  <li>The return value of every call is checked. Labels, fees and occupancy strings must match the formats above exactly.</li>
  <li>Fees and counts are ints: a fee is <code>20</code>, never <code>20.0</code>.</li>
  <li>No method raises and no method returns <code>None</code>. Every failure returns its own string.</li>
  <li>A vehicle must take the smallest fitting free spot. A small vehicle placed in a large spot while a small spot is free gets the wrong label, the wrong fee and the wrong occupancy.</li>
</ul>

<h3>Example</h3>
<pre><code>lot = ParkingLot(1, 1, 1)

lot.park("51A", "small")   # "S1"
lot.find("51A")            # "S1"
lot.available("small")     # 2
lot.occupancy()            # "S 1/1 M 0/1 L 0/1"
lot.leave("51A", 3)        # "S1 15"</code></pre>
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
