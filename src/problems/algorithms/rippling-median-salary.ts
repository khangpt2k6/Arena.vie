import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './rippling-median-salary.leetcode.json'
import referenceJavaScript from './rippling-median-salary.reference.js?raw'
import referencePython from './rippling-median-salary.reference.py?raw'
import starterJavaScript from './rippling-median-salary.starter.js?raw'
import starterPython from './rippling-median-salary.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Teams send their payroll as exports: a list of strings, one per employee,
sorted by salary from highest to lowest. Every export uses the same format:</p>
<ul>
  <li>An entry is three fields separated by commas: salary, employee name, designation. For example <code>"185000,Priya Shah,Account Executive"</code>.</li>
  <li>Spaces around a field are not part of it. <code>"  $150000 , Grace Kim ,VP Marketing  "</code> is a valid entry.</li>
  <li>The salary is whole dollars written in digits, optionally right after a <code>$</code>. There are no thousands separators.</li>
  <li>Names and designations never contain a comma. They may contain digits, spaces, periods, apostrophes and hyphens: <code>"SDR 2"</code>, <code>"Sean O'Neil"</code>.</li>
  <li>Equal salaries may appear, in any order among themselves.</li>
</ul>
<p>The median of a set of salaries is the middle one in sorted order when
there is an odd number of them, and the mean of the two middle ones when
there is an even number, which may end in <code>.5</code>.</p>
<p>Each level adds one method to <code>class Solution</code> in Python, or one
function in JavaScript.</p>
`

const source = `
<p>A Rippling Software Engineer candidate on Glassdoor described a one hour
coding round with two questions, the second extending the first. The first
gave two string arrays sorted in descending order, one for the sales team and
one for marketing, each entry holding a salary, an employee name and a
designation, and asked for the median salary across both teams. The second
asked for the median across n teams. The interviewers focused on testing:
the round was cleared by code that gave the right output on their test
cases. The exact entry format was not published, so the comma format here is
a reasonable guess; ask about it before you parse.</p>
<p>Intern reports point the same way. A Glassdoor intern review calls it "a
string parsing question to find median of the merge of two sorted lists",
and a 1point3acres full stack intern report lists "parsing lists and
computing median with complexity analysis" in the first video round. A
Rippling intern candidate in October 2026 got the median question and was
cut over the string handling.</p>
<p>Underneath it is LeetCode 4, Median of Two Sorted Arrays, which Rippling
also asks plain: an SDE intern loop in July 2025 asked "the median of two
sorted arrays and the median of n sorted arrays", the same two parts as here,
and SDE-1 loops in 2025 and 2026 asked it too. The editorial covers the
LeetCode 4 binary search in full.</p>
`

export const ripplingMedianSalary: Problem = {
  slug: 'rippling-median-salary',
  title: 'Median Salary Across Teams',
  difficulty: 'Hard',
  budgetMinutes: 50,
  companies: ['rippling'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Strings', 'Parsing', 'Binary search', 'Arrays'],
  oopFocus: [
    'Parse one field with one small function and call it everywhere',
    'Hide a descending list behind an index that counts from the low end',
    'Read only the entries the binary search touches',
  ],
  summary:
    "Rippling's disguised LeetCode 4: two payroll exports of salary, name and designation strings, sorted highest first, give the median salary, then do it across n teams.",
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 30,
      title: 'Sales and marketing',
      goal: 'Parse the salary and run the median search on a list sorted the other way',
      description: 'The first question of the round: two exports, one median.',
      statement: `
<p>Given the exports of two teams, <code>sales</code> and
<code>marketing</code>, return the median salary of everyone on both
teams.</p>
<ul>
  <li>Each export is sorted by salary from highest to lowest.</li>
  <li>Either team may be empty, but not both.</li>
  <li>Only the salaries matter. Names and designations are there to be parsed past.</li>
</ul>
<p>Write <code>medianSalary(sales, marketing)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= sales.length, marketing.length &lt;= 1000</code>, and <code>1 &lt;= sales.length + marketing.length</code></li>
  <li><code>0 &lt;= salary &lt;= 10<sup>7</sup></code></li>
  <li>Every entry follows the format above and is at most 100 characters long.</li>
</ul>
<p><strong>Follow-up:</strong> parsing every entry first and merging is
<code>O(m + n)</code>, and it passes. The interviewer will ask for the
complexity. Can you find the median while reading only
<code>O(log(m + n))</code> entries?</p>
`,
    },
    {
      level: 2,
      minutes: 20,
      title: 'Every team',
      goal: 'Binary search the salary when one cut no longer fixes the rest',
      description: 'The second question of the round: the same median across n teams.',
      statement: `
<p>Now every team sends its export. Given <code>teams</code>, a list of
exports in the same format, each sorted by salary from highest to lowest,
return the median salary of everyone on every team.</p>
<ul>
  <li>Any team may be empty, but there is at least one employee in total.</li>
  <li>With two teams the answer is the level 1 answer.</li>
</ul>
<p>Write <code>medianSalaryAcrossTeams(teams)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= teams.length &lt;= 1000</code></li>
  <li>The total number of employees <code>N</code> is between 1 and <code>5 * 10<sup>4</sup></code></li>
  <li><code>0 &lt;= salary &lt;= 10<sup>7</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> parsing everything and sorting is
<code>O(N log N)</code>. Can you do it in about
<code>O(k log N log V)</code> for <code>k</code> teams and a salary range
<code>V</code>, parsing only the entries you look at?</p>
`,
    },
  ],
  hints: [
    'Write salary(entry) first and test it alone: split on the first comma, trim the field, drop a leading $, convert to an integer. Everything else calls it.',
    'Parsing every salary into a list, reversing it and running LeetCode 4 (Median of Two Sorted Arrays) is a correct first answer. Say it, then improve it.',
    'A list sorted highest first is a list sorted lowest first read from the back. at(team, i) = salary(team[len(team) - 1 - i]) gives the i-th lowest salary without reversing anything.',
    'With at(), the LeetCode 4 binary search works unchanged: cut the shorter team after i of its lowest salaries, cut the other after half - i, and use infinities for an empty side.',
    'For n teams, binary search the salary x from 0 to 10^7. Count the salaries at most x on each team with a binary search on its export. The k-th lowest salary is the least x whose count reaches k.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What does an entry look like exactly?</strong> Separator, spaces, a dollar sign, cents, thousands separators. This is where the round is lost, so get one real example on the screen.</li>
  <li><strong>Which way is it sorted?</strong> Highest first. The LeetCode 4 solution you remember assumes lowest first.</li>
  <li><strong>Can a team be empty? Can salaries repeat?</strong> Yes and yes.</li>
  <li><strong>What comes back?</strong> A number, and an even headcount can give a half dollar.</li>
</ul>

<h3>Parse one field, in one place</h3>
<pre><code>def salary_of(entry):
    field = entry.split(',', 1)[0].strip()
    if field.startswith('$'):
        field = field[1:]
    return int(field)</code></pre>
<p>Every trap in the parsing sits in that function, so test it on its own
before anything else. The ones that cost people the round:</p>
<ul>
  <li><strong>Grabbing digits with a regex over the whole entry.</strong> <code>"150, Raj Patel, Intern 3"</code> has digits in the designation, and a pattern that takes the last number, or every digit, reads it wrong.</li>
  <li><strong>Splitting on <code>", "</code>.</strong> Some exports have no space after the comma and some pad both sides. Split on the comma and trim.</li>
  <li><strong>Forgetting the dollar sign.</strong> <code>int("$150000")</code> throws in Python, and <code>parseInt("$150000")</code> is <code>NaN</code> in JavaScript, which then compares false with everything and quietly breaks the search instead of crashing.</li>
  <li><strong>Splitting on spaces.</strong> Names and designations have spaces in them.</li>
</ul>

<h3>Level 1: the median without reversing</h3>
<p>The simple answer parses every salary, reverses both lists and runs
LeetCode 4, or merges them to the middle. It is
<code>O(m + n)</code>, correct, and worth saying first. The interviewer then
asks for the complexity, and the parse alone is already linear.</p>
<p>The better answer never builds the lists. An index that counts from the
low end turns a descending export into an ascending one, and a salary is
parsed only when the search reads it:</p>
<pre><code>def ascending(team, i):
    return salary_of(team[len(team) - 1 - i])</code></pre>
<p>With that, LeetCode 4 runs as written: binary search how many of the
shorter team's lowest salaries go to the low half, and the other team's cut
follows. It reads <code>O(log min(m, n))</code> entries.</p>
<pre><code>a, b = (sales, marketing) if len(sales) &lt;= len(marketing) else (marketing, sales)
m, n = len(a), len(b)
half = (m + n + 1) // 2
lo, hi = 0, m
while lo &lt;= hi:
    i = (lo + hi) // 2
    j = half - i
    low_a = ascending(a, i - 1) if i &gt; 0 else float('-inf')
    high_a = ascending(a, i) if i &lt; m else float('inf')
    low_b = ascending(b, j - 1) if j &gt; 0 else float('-inf')
    high_b = ascending(b, j) if j &lt; n else float('inf')
    if low_a &gt; high_b:
        hi = i - 1
    elif low_b &gt; high_a:
        lo = i + 1
    else:
        if (m + n) % 2:
            return float(max(low_a, low_b))
        return (max(low_a, low_b) + min(high_a, high_b)) / 2</code></pre>
<p>Flipping every comparison to work on the descending lists directly also
works, but it doubles the places an off-by-one can hide. The accessor keeps
the algorithm you already know intact.</p>

<h3>Level 2: n teams</h3>
<p>A cut in one export no longer fixes the cuts in the others, so search
the salary instead. For a value <code>x</code>, each team's count of salaries
at most <code>x</code> is one binary search on its export, since those
salaries sit at its end. The k-th lowest salary overall is the least
<code>x</code> whose total count reaches <code>k</code>.</p>
<pre><code>def kth_lowest(k):
    lo, hi = 0, 10**7
    while lo &lt; hi:
        mid = (lo + hi) // 2
        if sum(count_at_most(team, mid) for team in teams) &gt;= k:
            hi = mid
        else:
            lo = mid + 1
    return lo</code></pre>
<p>That is <code>O(k log N log V)</code> parses for <code>k</code> teams. A
heap of each team's lowest salary, walked to the middle, is
<code>O(N log k)</code> and is a fine answer to say first, since it is the
k-way merge from merge sort.</p>

<h3>Common traps</h3>
<ul>
  <li>Running the ascending LeetCode 4 code on the exports as given. It returns a wrong number without an error on most inputs.</li>
  <li>Integer division for the even case, which drops the half dollar.</li>
  <li>Searching the longer team in level 1, which pushes <code>j</code> out of range.</li>
  <li><code>hi = m - 1</code>. The cut can sit after the last salary, so <code>i</code> runs over <code>0..m</code> inclusive, and with <code>m - 1</code> the case where the whole shorter team belongs low is never tried.</li>
  <li>Reading index <code>i - 1</code> when <code>i</code> is 0. In Python that is index <code>-1</code>, the other end of the list, and the search goes quietly wrong instead of crashing. Use the infinities.</li>
  <li>Mixing the two ways to round <code>half</code>. With <code>(m + n + 1) // 2</code> the odd median is <code>max</code> of the low side; with <code>(m + n) // 2</code> it is <code>min</code> of the high side. Pick one.</li>
  <li>Not running it. Rippling's interviewers run their own cases, and a version that passes on the examples but not on an empty team is a fail.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>The median for one designation.</strong> Filtering breaks the index arithmetic. Build a per designation list once, or fall back to the value search with a filtered count.</li>
  <li><strong>Salaries with cents, or in other currencies.</strong> Parse to integer cents, and convert with an exact rate before comparing.</li>
  <li><strong>Exports too big for memory.</strong> The value search only needs random access to each file, or a running count while streaming each export once per probe.</li>
  <li><strong>Percentiles.</strong> The 90th percentile is <code>kth_lowest(ceil(0.9 * N))</code>; nothing else changes.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./rippling-median-salary.tests.json').then((module) => module.default as TestCase[]),
}
