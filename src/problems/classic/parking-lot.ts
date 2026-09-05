import type { Problem, TestCase } from '../types'
import cases from './parking-lot.tests.json'
import referencePython from './parking-lot.reference.py?raw'
import runnerPython from './parking-lot.runner.py?raw'
import starterPython from './parking-lot.starter.py?raw'

const description = `
<p>The parking lot is a classic object oriented design interview. It is small enough to finish in one sitting and roomy enough to expose anyone who is piling everything into a single class.</p>

<h3>Sizes and spots</h3>
<ul>
  <li>Three sizes, ordered <code>small</code>, <code>medium</code>, <code>large</code>.</li>
  <li>A vehicle fits any spot of its own size or larger, and never a smaller one.</li>
  <li>Spot labels are the capitalized first letter plus a 1 based index, for example <code>S1</code>, <code>M2</code>, <code>L1</code>.</li>
</ul>

<h3>Interface to implement</h3>
<ul>
  <li><code>ParkingLot(small, medium, large)</code> builds a lot with that many spots of each size.</li>
  <li><code>park(plate, size)</code> picks the smallest free spot that fits, preferring the lowest index inside that group. Returns the spot label. With nothing that fits it returns <code>full</code>. A plate that is already parked returns <code>already parked</code>.</li>
  <li><code>leave(plate, hours)</code> frees the spot and returns <code>LABEL FEE</code>. A plate that is not in the lot returns <code>not found</code>.</li>
  <li><code>find(plate)</code> returns the label of the occupied spot, or <code>not found</code>.</li>
  <li><code>available(size)</code> counts every free spot a vehicle of that size could use, including larger ones.</li>
  <li><code>occupancy()</code> returns a string shaped like <code>S 1/2 M 0/2 L 1/1</code>, always all three groups in that order.</li>
</ul>

<h3>Pricing</h3>
<p>Priced by the size of the spot, not the size of the vehicle. Small is 5 per hour, medium is 10 per hour, large is 20 per hour. Hours are billed at a minimum of 1, even when 0 is passed in.</p>
`

export const parkingLot: Problem = {
  slug: 'parking-lot',
  title: 'Multi Size Parking Lot',
  difficulty: 'Medium',
  category: 'classic',
  topics: ['Modelling', 'Resource allocation', 'Billing'],
  oopFocus: [
    'Turn every noun in the spec into a class',
    'Put behaviour next to the data it uses',
    'Avoid a single coordinator class that does everything',
  ],
  summary:
    'Design a three size parking lot with a smallest fitting spot rule, plate lookup and hourly billing.',
  description,
  levels: [
    {
      level: 1,
      title: 'Assigning spots',
      goal: 'The smallest fitting spot rule',
      description:
        'Build the spot class and the group of same size spots. Implement the smallest fitting spot rule, and the rule that a larger vehicle never squeezes into a smaller spot.',
    },
    {
      level: 2,
      title: 'Coming and going',
      goal: 'Leaving, duplicate plates, counting free spots',
      description:
        'Leaving has to return the spot for the next arrival. Counting free spots has to include every spot larger than the vehicle.',
    },
    {
      level: 3,
      title: 'Billing',
      goal: 'Rates by spot size',
      description:
        'The fee follows the spot, not the vehicle, so a small car that overflowed into a large spot pays the large rate. Hours are billed at a minimum of 1.',
    },
  ],
  hints: [
    'Every noun in the spec wants to be a class. A spot, a group of same size spots, and the lot are three different things.',
    'Let the spot answer whether it is free and whether it fits a given vehicle size. The lot does not need those details.',
    'Keep a dict from plate to spot. Without it every lookup turns into a scan of the whole lot.',
    'On departure read the size off the spot rather than storing the vehicle size. The rate table is keyed by spot.',
  ],
  editorial: `
<p>Everyone can make this one work. What separates the answers is whether the code reads like the problem statement.</p>
<h3>Three classes, three questions</h3>
<ul>
  <li><strong>Spot</strong> answers: am I free, and do I fit this size.</li>
  <li><strong>Level</strong> answers: does this group have a free spot, and how many are left.</li>
  <li><strong>ParkingLot</strong> answers: where should this vehicle go, who is parked where, and what does it cost.</li>
</ul>
<p>If you find yourself writing nested loops over individual spots inside <code>ParkingLot</code>, the two lower classes are missing.</p>
<h3>The assignment rule</h3>
<p>Walk the groups in ascending size order and skip any group smaller than the vehicle. The first group with a free spot is the one you want. That expresses the smallest fitting phrase from the spec directly, with no sorting at all.</p>
<h3>Common traps</h3>
<ul>
  <li>Charging by vehicle size instead of spot size.</li>
  <li>Forgetting to release the spot on departure, so the lot fills up for no reason.</li>
  <li>Letting the same plate park twice, which desynchronizes the lookup map from reality.</li>
  <li>Counting free spots only in the matching size group and missing every larger one.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
