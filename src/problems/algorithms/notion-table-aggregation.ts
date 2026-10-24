import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './notion-table-aggregation.leetcode.json'
import referenceJavaScript from './notion-table-aggregation.reference.js?raw'
import referencePython from './notion-table-aggregation.reference.py?raw'
import starterJavaScript from './notion-table-aggregation.starter.js?raw'
import starterPython from './notion-table-aggregation.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A Notion database can show a calculation under each column: a sum, a
count, an average. Here the database is a plain table of rows, and each row
is a pair <code>[key, value]</code>: a string naming a group and an integer.</p>
<ul>
  <li>Keys are compared exactly. <code>"Eng"</code>, <code>"eng"</code> and <code>"Eng "</code> are three different keys.</li>
  <li>Every answer is a list of rows sorted by key in ascending order, comparing character codes. So <code>"B"</code> comes before <code>"a"</code>, and <code>"10"</code> before <code>"9"</code>.</li>
</ul>
<p>Each level adds one method to <code>class Solution</code> in Python, or one
function in JavaScript.</p>
`

const source = `
<p>PracHub lists
<a href="https://prachub.com/coding-questions/implement-table-aggregation" target="_blank" rel="noreferrer">Implement Table Aggregation</a>
as a Notion Software Engineer technical screen question, published 1
February 2026. Level 1 is that statement: rows of <code>(key, value)</code>,
return the sum per key. The report behind it, posted in Chinese, says the
original is on 1point3acres, that the last question was how to support MAX,
and that the table being too large to fit in memory came up after that. Both
were talked through, not coded, and the candidate passed.</p>
<p>A 1point3acres full time SWE phone screen from
<a href="https://www.1point3acres.com/interview/thread/1171948" target="_blank" rel="noreferrer">January to March 2026</a>
is summarized as table aggregation plus handling large data. The post itself
is behind a login.
<a href="https://www.interviewdb.io/question/notion/table-aggregation" target="_blank" rel="noreferrer">InterviewDB</a>
lists "Table Aggregation" with 12 reports, the last on 2 October 2026,
tagged phone screen and onsite. Its text is locked.</p>
<p>All of these are full time loops; no intern report names this question.
Levels 2 and 3 turn the two discussion follow-ups into code, so they are not
from a report. The set of five operations mirrors the calculations a Notion
database column offers, and the batch format is this version's way to make
the memory question something a judge can check.</p>
`

export const notionTableAggregation: Problem = {
  slug: 'notion-table-aggregation',
  title: 'Table Aggregation',
  difficulty: 'Easy',
  budgetMinutes: 25,
  companies: ['notion'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Hash map', 'Sorting', 'Design'],
  oopFocus: [
    'Group in one pass with a dictionary, then sort the keys once',
    'Keep a small running state per key and derive every answer from it',
    'Make a new aggregation one entry in a table of functions, not a new branch',
  ],
  summary:
    'Sum a table of key and value rows by key, then compute several aggregations at once, then keep the totals right while rows arrive in batches.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Sum by key',
      goal: 'One pass with a dictionary, one sort',
      description: 'For each distinct key, the sum of its values.',
      statement: `
<p>Given <code>rows</code>, return one row <code>[key, sum]</code> for every
distinct key, where <code>sum</code> is the total of that key's values. Sort
the result by key as described above.</p>
<ul>
  <li>A key whose values add up to <code>0</code> is still listed.</li>
  <li>With no rows, return an empty list.</li>
</ul>
<p>Write <code>aggregateTable(rows)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= rows.length &lt;= 10<sup>5</sup></code></li>
  <li>Every key is 1 to 20 characters: letters, digits and spaces.</li>
  <li><code>-10<sup>6</sup> &lt;= value &lt;= 10<sup>6</sup></code>. A sum may not fit in 32 bits.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case has 6,000 rows over 3,000
keys, with a 300 ms limit. Finding the distinct keys first and then
summing each one with a pass over all rows is O(rows &times; keys) and runs
past it. Do it in one pass.</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'More than SUM',
      goal: 'One running state per key, many answers',
      description: 'Compute any mix of SUM, COUNT, MIN, MAX and AVG per key.',
      statement: `
<p>The interviewer asks how you would support MAX as well as SUM. Support
five operations, named by these strings:</p>
<ul>
  <li><code>"SUM"</code>: the total of the key's values.</li>
  <li><code>"COUNT"</code>: how many rows have the key.</li>
  <li><code>"MIN"</code> and <code>"MAX"</code>: the smallest and the largest of its values.</li>
  <li><code>"AVG"</code>: the mean of its values, <code>SUM / COUNT</code>, as a decimal. Return the plain division; the judge rounds every number to 5 decimal places before comparing.</li>
</ul>
<p>Given <code>rows</code> and a list <code>ops</code> of operation names,
return one row per distinct key, sorted by key: the key, then one value for
each name in <code>ops</code>, in the order <code>ops</code> lists them.</p>
<p>Write <code>aggregateMany(rows, ops)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 constraints hold.</li>
  <li><code>1 &lt;= ops.length &lt;= 5</code>. Each entry is one of the five names, and a name may appear more than once.</li>
</ul>
<p><strong>Follow-up:</strong> what would you change to add a sixth
operation, say the number of distinct values? Which of the six could you
not compute from a fixed amount of state per key?</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      stretch: true,
      title: 'Rows in batches',
      goal: 'Fold each batch into the running state',
      description: 'The table arrives in batches, and the totals update after each one.',
      statement: `
<p>Then the follow-up: the table is too large to hold in memory. Rows now
arrive in <code>batches</code>, and after each batch the column footer has
to show the aggregations over every row seen so far, as a Notion database
does while it loads.</p>
<p>Return a list with one table per batch: the table after batch
<code>i</code> is what level 2 returns for all rows of batches
<code>0</code> to <code>i</code>, with the same <code>ops</code>.</p>
<ul>
  <li>A batch may be empty. Its table is then the same as the one before it, or an empty table if nothing has arrived yet.</li>
  <li>With no batches, return an empty list.</li>
</ul>
<p>Write <code>aggregateBatches(batches, ops)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= batches.length &lt;= 1000</code>, and there are at most <code>10<sup>5</sup></code> rows across all batches.</li>
  <li>At most 50 distinct keys across all batches.</li>
  <li>Keys, values and <code>ops</code> follow the level 2 rules.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case has 300 batches of 20 rows,
with a 250 ms limit. Running level 2 again on every row so far after each
batch is O(batches &times; rows) and runs past it. What is
the least you can keep per key, without keeping the rows?</p>
`,
    },
  ],
  hints: [
    'Level 1: a dictionary from key to running total. totals[key] = totals.get(key, 0) + value in Python, or a Map with ?? 0 in JavaScript. Sort the keys once at the end.',
    'In JavaScript, sort() with no comparator compares strings by UTF-16 code units, which matches Python\'s sorted() on these keys. Do not use localeCompare: it puts "a" before "B".',
    'Level 2: you do not need a dictionary per operation. Keep four numbers per key, count, sum, min and max, and every one of the five answers is a function of them.',
    'Map each operation name to a small function of that state. Then building a row is one loop over ops, and adding an operation is one new entry.',
    'AVG is sum / count. In Python 3 that is already a float division; in JavaScript every number is a double. Do not round it yourself.',
    'Level 3: the state from level 2 does not care whether rows came in one list or many. Keep one dictionary across all batches, fold each batch into it, and build a table from it after each batch.',
    'Never average averages. A batch with one row of 10 and a batch with three rows of 1 average to 13 / 4 = 3.25, not (10 + 1) / 2 = 5.5.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Output order?</strong> The original says any order. Fixing one, sorted by key, makes it testable. Ask what order the caller needs, because sorting costs O(k log k) and may be unnecessary.</li>
  <li><strong>Can values be negative? Can sums overflow?</strong> Yes and maybe. Python ints do not overflow; in Java use <code>long</code>.</li>
  <li><strong>Are keys case sensitive? Trimmed?</strong> Exact here. A real table would often normalise them first.</li>
  <li><strong>What is AVG of a key with no rows?</strong> It cannot happen here, since a key only exists if it has a row. In SQL it would be NULL.</li>
</ul>

<h3>Level 1: one dictionary, one sort</h3>
<pre><code>def aggregateTable(self, rows):
    totals = {}
    for key, value in rows:
        totals[key] = totals.get(key, 0) + value
    return [[key, totals[key]] for key in sorted(totals)]</code></pre>
<p>O(n) for the pass and O(k log k) to sort k keys. A
<code>defaultdict(int)</code> works too. Be careful with
<code>Counter</code> arithmetic: <code>a + b</code> on two counters keeps
only the keys whose total is positive, so a key that sums to zero or below
disappears.</p>

<h3>Level 2: a running state, and functions over it</h3>
<p>One dictionary per operation works but repeats the loop five times. The
better shape keeps one small state per key and computes every answer from
it at the end:</p>
<pre><code>FINISH = {
    "SUM":   lambda c, s, lo, hi: s,
    "COUNT": lambda c, s, lo, hi: c,
    "MIN":   lambda c, s, lo, hi: lo,
    "MAX":   lambda c, s, lo, hi: hi,
    "AVG":   lambda c, s, lo, hi: s / c,
}

def aggregateMany(self, rows, ops):
    state = {}
    for key, value in rows:
        if key not in state:
            state[key] = [1, value, value, value]
        else:
            st = state[key]
            st[0] += 1; st[1] += value
            st[2] = min(st[2], value); st[3] = max(st[3], value)
    return [[key] + [FINISH[op](*state[key]) for op in ops]
            for key in sorted(state)]</code></pre>
<ul>
  <li>Initialise MIN and MAX from the first value, not from <code>0</code>. A key whose values are all negative has a negative MAX.</li>
  <li>Adding an operation is one entry in <code>FINISH</code>, plus more state only if the existing four numbers cannot produce it. That is the extensibility the original follow-up is asking about.</li>
  <li>Distinct count, median and mode cannot come from a fixed state: they need the values themselves, or a sketch (HyperLogLog for distinct counts, t-digest for quantiles) if an estimate is acceptable.</li>
</ul>

<h3>Level 3: the state is the answer to the memory question</h3>
<p>Count, sum, min and max can be updated one row at a time and never need
an old row again. So the same state, kept across batches, gives the right
table after every batch:</p>
<pre><code>def aggregateBatches(self, batches, ops):
    state, tables = {}, []
    for batch in batches:
        fold(state, batch)            # the level 2 loop
        tables.append(table(state, ops))
    return tables</code></pre>
<p>Rows cost O(1) each. Each table costs O(k log k) for k keys so far, and
the batches never have to be kept.</p>

<h3>When even the keys do not fit</h3>
<p>That is the next question in a real round. The usual answers:</p>
<ul>
  <li><strong>Hash partitioning.</strong> Read the table once and write each row to one of P files by <code>hash(key) % P</code>. Every key lands in exactly one file, so each file can be aggregated alone in memory and the results concatenated.</li>
  <li><strong>External sort.</strong> Sort the rows by key on disk (sorted runs, then a k-way merge). Equal keys are then adjacent, and one pass with one running state at a time aggregates them.</li>
  <li><strong>Map and reduce.</strong> Many workers each aggregate their own slice into partial states, then partial states for the same key are combined. This only works for operations whose state merges: sums and counts add, mins take the min. That is why AVG has to travel as (sum, count) and never as an average.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li>Level 1 and 2: O(n + k log k) time, O(k) space for k distinct keys.</li>
  <li>Level 3: O(n + b &middot; k log k) time for b batches, O(k) space beyond the output.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>A pass over all rows for each distinct key: O(n &middot; k).</li>
  <li>Starting MAX at <code>0</code> or MIN at <code>0</code>.</li>
  <li>Integer division for AVG, such as <code>//</code> in Python or a Java <code>int</code> division.</li>
  <li>Dropping keys whose sum is zero, for example by filtering a <code>Counter</code>.</li>
  <li><code>localeCompare</code> in JavaScript, which sorts <code>"a"</code> before <code>"B"</code>.</li>
  <li>Level 3: recomputing from every row so far after each batch, or averaging the batch averages.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./notion-table-aggregation.tests.json').then((module) => module.default as TestCase[]),
}
