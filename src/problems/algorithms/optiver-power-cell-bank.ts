import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './optiver-power-cell-bank.leetcode.json'
import referenceJavaScript from './optiver-power-cell-bank.reference.js?raw'
import referencePython from './optiver-power-cell-bank.reference.py?raw'
import starterJavaScript from './optiver-power-cell-bank.starter.js?raw'
import starterPython from './optiver-power-cell-bank.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You write the dispatch logic of a battery bank that powers an industrial
load. Cells are loaded into a bank of racks, lose charge as time passes, and
are pulled out in batches.</p>
<p>Implement the <code>PowerCellBank</code> class.</p>
<h3>Racks</h3>
<ul>
  <li>The bank has <code>numRacks</code> racks in a row. Rack 1 is the front rack.</li>
  <li>Rack <code>i</code> holds at most <code>2^i</code> cells: 2, 4, 8, and so on.</li>
</ul>
<h3>The life of a cell</h3>
<p>A cell is loaded at some time with a rated duration. Let
<code>t = timestamp - loadTime</code> at the moment of a call.</p>
<table>
  <tr><th>State</th><th>When</th><th>In the bank?</th></tr>
  <tr><td>charged</td><td><code>t &lt; ratedDuration</code></td><td>yes</td></tr>
  <tr><td>depleted</td><td><code>ratedDuration &lt;= t &lt; 2 * ratedDuration</code></td><td>yes</td></tr>
  <tr><td>spent</td><td><code>t &gt;= 2 * ratedDuration</code></td><td>no</td></tr>
</table>
<ul>
  <li>The state changes on its own as time passes. Nobody calls an update.</li>
  <li>A spent cell is gone. It takes no slot, it is never dispatched or counted, and its id can be loaded again.</li>
  <li>From here on, "cell" means a cell that is not spent.</li>
</ul>
<h3>Charge order</h3>
<ul>
  <li>The charge a cell has left is <code>loadTime + ratedDuration - timestamp</code>. It is positive for a charged cell, and zero or negative for a depleted one.</li>
  <li>The <strong>most charged</strong> cell has the largest value. The <strong>most depleted</strong> cell has the smallest.</li>
  <li>On a tie, either way, pick the smaller <code>cellId</code> in plain string order (<code>"a" &lt; "b"</code>).</li>
</ul>
<p>Each test case is two lines: the operations, then their arguments. The
judge builds the object with the first operation and calls the rest in order.
The expected output is the return value of each call, with <code>null</code>
for the constructor. Timestamps never go down from one call to the next.</p>
`

const source = `
<p>This is the most reported question of Optiver's software engineering
online assessment in the Summer 2027 cycle.
<a href="https://www.fastprep.io/problems/optiver-power-cell-bank" target="_blank" rel="noreferrer">FastPrep</a>
tags it for both intern and new grad assessments, counts 17 reports on its
<a href="https://www.fastprep.io/optiver-interview" target="_blank" rel="noreferrer">Optiver page</a>
and lists sightings on September 6, 8, 21 and 26, October 21 and 23, and
November 2 and 18, 2026. The 1point3acres
<a href="https://www.1point3acres.com/interview/company/Optiver" target="_blank" rel="noreferrer">Optiver list</a>
has intern assessment threads from the same weeks (August 12 and 18,
September 23, November 17, 2026), but their bodies are locked, so they cannot
be tied to this exact question.</p>
<p>The rules here follow the reported task: racks of capacity 2, 4, 8, the
three states, the charge order with the id tie-break, and the two parts of a
discharge. The report names the methods <code>load_cell</code> and
<code>discharge</code>. This site spells them in camelCase and returns the
same values.</p>
<p>What is reconstructed: the wording is ours, and the real assessment gives
the whole task at once in one long statement. The three levels are this
site's split, so the rules can be learned one at a time. No report says how
far a passing candidate got, so the stretch mark on level 3 is our call, not
a reported cutoff. FastPrep notes that
source photos differ on whether the upper bounds on racks and batch size are
inclusive. The real task uses timestamps with millisecond precision. The
tests here keep every time on a multiple of 0.125, so floating point sums are
exact and a tie is a real tie.</p>
`

export const optiverPowerCellBank: Problem = {
  slug: 'optiver-power-cell-bank',
  title: 'Power Cell Bank',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['optiver'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Simulation', 'Design', 'Sorting', 'Heap'],
  oopFocus: [
    'Derive a state from timestamps on demand, with no update loop',
    'Purge dead entries in one place so every rule sees the same live set',
    'Keep each rule of a long spec in its own small method',
  ],
  summary:
    'Racks of 2, 4, 8 cells that go from charged to depleted to spent. Load cells, dispatch the most charged first, shift cells forward, then balance neighbouring racks.',
  source,
  description,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 20,
      title: 'Load and discharge',
      goal: 'States from timestamps, most charged first',
      description: 'Fill racks front to back and dispatch from the front rack.',
      statement: `
<p>Implement these methods:</p>
<ul>
  <li><code>PowerCellBank(numRacks)</code> starts an empty bank.</li>
  <li><code>loadCell(timestamp, cellId, ratedDuration)</code> puts a fresh cell into the frontmost rack that has a free slot and returns <code>true</code>. It returns <code>false</code> if every rack is full. No cell in the bank has the same id at that moment.</li>
  <li><code>discharge(timestamp, maxDispatch)</code> dispatches up to <code>maxDispatch</code> cells, one pull at a time, and returns them in order.</li>
</ul>
<p>One pull:</p>
<ul>
  <li>The <strong>active rack</strong> is the frontmost rack that holds a cell. If there is none, the bank is empty and the call stops early.</li>
  <li>The most charged cell of the active rack leaves the bank. Its id can be loaded again later.</li>
  <li>No other cell moves.</li>
</ul>
<p>Each returned entry is <code>"cellId:state"</code>, where the state is
<code>charged</code> or <code>depleted</code> at the call's timestamp, for
example <code>["c2:charged", "c7:depleted"]</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= numRacks &lt;= 16</code></li>
  <li><code>ratedDuration &gt; 0</code> and <code>1 &lt;= maxDispatch &lt;= 1024</code></li>
  <li>Timestamps are positive or zero and never decrease. Calls at the same timestamp run in the order given.</li>
  <li>Every timestamp and duration in the tests is a multiple of 0.125, so sums and differences are exact.</li>
  <li>Ids are non-empty ASCII strings. At most 1,500 calls per test.</li>
</ul>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Shift forward',
      goal: 'Every pull drags one cell forward per rack',
      description: 'After each pull the racks behind refill the hole.',
      statement: `
<p>The bank keeps its best cells near the front. A pull now has a second
step.</p>
<ul>
  <li><strong>Dispatch</strong>, as before: the most charged cell of the active rack leaves.</li>
  <li><strong>Shift</strong>: the free slot in the active rack is filled by the most charged cell of the rack right behind it. That frees a slot in that rack, which is filled from the rack behind it, and so on toward the back.</li>
  <li>The shift stops when the rack behind is empty, or when there is no rack behind. It does not skip over an empty rack.</li>
  <li>A cell that moved forward can be dispatched by the very next pull.</li>
</ul>
<p><code>loadCell</code> does not change: it still uses the frontmost rack
with a free slot, which after a shift is usually further back.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The same limits as level 1.</li>
  <li>A hidden case makes 1,500 calls on 7 racks.</li>
</ul>
`,
    },
    {
      level: 3,
      minutes: 25,
      stretch: true,
      title: 'Balance the racks',
      goal: 'Swap depleted cells back before pulling',
      description: 'One balancing pass at the start of every discharge.',
      statement: `
<p>Every <code>discharge</code> call now starts with one balancing pass,
before the first pull. Spent cells are dropped first, as always.</p>
<ul>
  <li>A rack is <strong>below sag</strong> when it holds at least one cell and fewer than half of its cells are charged: <code>2 * chargedCount &lt; cellCount</code>.</li>
  <li>Visit the racks from front to back. The last rack has no rack behind it and is skipped.</li>
  <li>For rack <code>k</code>, while rack <code>k</code> is below sag <strong>and</strong> rack <code>k + 1</code> holds at least one charged cell, swap two cells: the most depleted cell of rack <code>k</code> and the most charged cell of rack <code>k + 1</code> trade places.</li>
  <li>When either condition fails, move on to rack <code>k + 1</code>. A cell pushed back by one swap can be pushed back again there.</li>
</ul>
<p>Then the pulls run as in level 2. The pass runs once per call, not once
per pull.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The same limits as level 1.</li>
  <li>Exactly half charged is not below sag.</li>
</ul>
`,
    },
  ],
  hints: [
    'Store two numbers per cell: when it was loaded and its rated duration. The state is a comparison at call time. Do not store "charged" as a field.',
    'Start every method by dropping the spent cells from every rack. After that no rule has to say "unless it is spent".',
    'The charge left is loadTime + ratedDuration - timestamp. The timestamp is the same for every cell in a call, so ordering by loadTime + ratedDuration gives the same order.',
    'Write one helper that picks the most charged cell of a rack and one that picks the most depleted, both with the id tie-break. Every level reuses them.',
    'Level 2: after a pull from rack i, loop while rack i + 1 exists and is not empty: move its most charged cell into rack i, then i += 1.',
    'Level 3: each swap adds one charged cell to rack k, so the loop ends. Recount after every swap, and check the rack behind for a charged cell before you pick one.',
  ],
  editorial: `
<h3>Read the spec before you type</h3>
<p>The real task is one long statement. A candidate who got the sibling CPU
temperature task in November 2026 said most of the time went to reading it.
Mark the rules that are easy to get wrong:</p>
<ul>
  <li><strong>Thresholds.</strong> At exactly <code>t = ratedDuration</code> a cell is depleted. At exactly <code>t = 2 * ratedDuration</code> it is spent.</li>
  <li><strong>One tie-break for both directions.</strong> Most charged and most depleted both prefer the smaller id.</li>
  <li><strong>Spent means absent.</strong> It frees the slot and the id, and it is left out of every count.</li>
  <li><strong>A depleted cell is still dispatched.</strong> It just comes out labelled <code>depleted</code>.</li>
</ul>

<h3>Level 1: derive, do not store</h3>
<p>Keep each rack as a map from id to <code>(loadTime, ratedDuration)</code>.
Nothing ticks. Each call computes what it needs from the timestamp it was
given.</p>
<pre><code>def _drop_spent(self, timestamp):
    for rack in self._racks:
        for cell in [c for c, (loaded, rated) in rack.items()
                     if timestamp - loaded &gt;= 2 * rated]:
            del rack[cell]

def loadCell(self, timestamp, cellId, ratedDuration):
    self._drop_spent(timestamp)
    for rack, capacity in zip(self._racks, self._capacity):
        if len(rack) &lt; capacity:
            rack[cellId] = (timestamp, ratedDuration)
            return True
    return False</code></pre>
<p>The pick is a <code>min</code> with a tuple key. Sorting by the end of the
rated window is the same as sorting by charge left, because the call's
timestamp is subtracted from every cell alike.</p>
<pre><code>def _most_charged(rack):
    return min(rack, key=lambda c: (-(rack[c][0] + rack[c][1]), c))</code></pre>

<h3>Level 2: move the hole to the back</h3>
<p>Think of the free slot as the thing that moves. It starts in the active
rack and walks backwards, and each step pulls the best cell of the next rack
into it.</p>
<pre><code>def _shift_inward(self, vacated):
    index = vacated
    while index + 1 &lt; len(self._racks) and self._racks[index + 1]:
        behind = self._racks[index + 1]
        cell = self._most_charged(behind)
        self._racks[index][cell] = behind.pop(cell)
        index += 1</code></pre>
<p>Two things follow. The front rack can now dispatch a cell that was loaded
far back a moment ago. And the free slot ends up in the last rack that had a
cell, so the next <code>loadCell</code> lands there.</p>

<h3>Level 3: the balancing pass</h3>
<pre><code>def _equalise(self, timestamp):
    for index in range(len(self._racks) - 1):
        front, rear = self._racks[index], self._racks[index + 1]
        while front and self._below_sag(front, timestamp):
            if not any(self._is_charged(c, timestamp) for c in rear.values()):
                break
            weak, strong = self._most_depleted(front), self._most_charged(rear)
            front[strong], rear[weak] = rear.pop(strong), front.pop(weak)</code></pre>
<p>A rack below sag holds a depleted cell, so its most depleted cell is
depleted. The most charged cell of the rear rack is charged, because the loop
checked that one exists. Each swap raises the charged count of the front rack
by one, so the loop ends after at most half a rack of swaps.</p>

<h3>Complexity</h3>
<ul>
  <li>With <code>n</code> cells in a rack, the scan version costs O(n) per pick. A pull does one pick per rack, so <code>discharge</code> is O(maxDispatch * total cells) in the worst case. At 16 racks and 1,024 pulls that is still fine for an assessment.</li>
  <li>To do better, keep two heaps per rack (most charged on top, most depleted on top) and delete lazily: a cell that left the rack stays in the heap until it reaches the top, where you check it against the rack's map and throw it away. A pick becomes O(log n) amortised.</li>
  <li>The charged count per rack can also be kept incrementally, but it changes with time alone, so the simple recount is the safer thing to write under a clock.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Comparing <code>t &gt; ratedDuration</code> where the spec says <code>&gt;=</code>. The hidden cases sit exactly on both thresholds.</li>
  <li>Breaking ties by load order. The spec says the smaller id, and dict order hides the bug on small inputs.</li>
  <li>Letting a spent cell keep its slot, so a later <code>loadCell</code> wrongly returns <code>false</code>.</li>
  <li>Level 2: shifting across an empty rack. The shift stops there, and the cells further back wait until the front racks are empty.</li>
  <li>Level 3: running the balancing pass before every pull, or picking the swap partner from the whole rear rack without checking that a charged cell is in it.</li>
  <li>Level 3: treating exactly half charged as below sag.</li>
</ul>

<h3>In the real assessment</h3>
<p>Work the first sample by hand before coding and write the state of every
rack after each call. The samples settle most of the questions the text
leaves open. Then code in the order of this page: lifecycle, pull, shift,
balance. A version that gets the early rules right is worth more than a
full one that breaks on the first tie.</p>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./optiver-power-cell-bank.tests.json').then((module) => module.default as TestCase[]),
}
