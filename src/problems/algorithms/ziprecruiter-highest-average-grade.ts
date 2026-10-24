import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './ziprecruiter-highest-average-grade.leetcode.json'
import referenceJavaScript from './ziprecruiter-highest-average-grade.reference.js?raw'
import referencePython from './ziprecruiter-highest-average-grade.reference.py?raw'
import starterJavaScript from './ziprecruiter-highest-average-grade.starter.js?raw'
import starterPython from './ziprecruiter-highest-average-grade.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>The warm-up of a four question coding assessment: parse a list of short
strings, group them by name and pick a winner. Write it as one method of
<code>class Solution</code> in Python, or one function in JavaScript.</p>
`

const source = `
<p>A ZipRecruiter software engineer candidate on
<a href="https://www.glassdoor.com/Interview/ZipRecruiter-Interview-E531004-RVW80677295.htm" target="_blank" rel="noreferrer">Glassdoor</a>
(October 2023) described the OA as four easy to medium questions in 70
minutes, one of them about finding the student with the best average from a
list of student and grade strings. The 1point3acres ZipRecruiter problem
list has the same question as
<a href="https://www.1point3acres.com/interview/problems/ziprecruiter-coder-writing" target="_blank" rel="noreferrer">Coderwriting</a>,
with records of a name, a colon and a grade from 1 to 5, and a promise that
no two averages are equal (this problem only promises a single leader).
Names with spaces, the samples and the limits are this problem's own.</p>
<p>The four question format is the older ZipRecruiter OA. Reports from late
2025 on describe a multi-level industry style OA instead, so treat this as
the warm-up question of that older test.</p>
`

export const ziprecruiterHighestAverageGrade: Problem = {
  slug: 'ziprecruiter-highest-average-grade',
  title: 'Highest Average Grade',
  difficulty: 'Easy',
  budgetMinutes: 15,
  companies: ['ziprecruiter'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Hash maps', 'Strings', 'Parsing'],
  oopFocus: [
    'Parse each record with one split, from the right',
    'Keep a sum and a count per name, not a list of grades',
    'Compare averages without dividing',
  ],
  summary:
    'Parse "name: grade" records and return the student with the highest average grade.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Top of the class',
      goal: 'Group by name, then compare averages',
      description: 'The student whose grades average highest.',
      statement: `
<p>A teacher kept a log of grades. Every entry of <code>records</code> has
the form <code>"name: grade"</code>: the student's name, a colon, one space
and a grade from 1 to 5. A student can appear many times.</p>
<p>Return the name of the student with the highest average grade.</p>
<ul>
  <li>A name is ASCII letters and spaces, never a colon. <code>"Mary Ann: 4"</code> is a grade of 4 for <code>"Mary Ann"</code>.</li>
  <li>Names are compared exactly: <code>"ruby"</code> and <code>"Ruby"</code> are two students.</li>
  <li>Exactly one student has the highest average, so the answer is unique. Lower averages may tie.</li>
</ul>
<p>Write <code>bestStudent(records)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= records.length &lt;= 2 &times; 10<sup>4</sup></code></li>
  <li>Names are 1 to 20 characters. Grades are whole numbers from 1 to 5.</li>
</ul>
`,
    },
  ],
  hints: [
    'Split each record into the name and the grade. Splitting on ": " works because a name never contains a colon.',
    'Keep two maps, or one map of [sum, count], keyed by name. One pass over the records fills them.',
    'The highest total is not the highest average: a student with ten grades of 3 has more points than a student with one 5.',
    'To compare a/b with c/d without floats, compare a * d with c * b. With these limits floats are also fine, but the cross product never needs a second thought.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Can averages tie?</strong> Not for first place here. If the interviewer says they can, ask for the rule (first alphabetically is common).</li>
  <li><strong>Is the format exact?</strong> Here yes: one colon, one space, one digit. In the real round ask about spaces and invalid lines before writing the parser.</li>
  <li><strong>Average of what?</strong> Of every grade the student received, each counted once.</li>
</ul>

<h3>One pass, then a max</h3>
<pre><code>def bestStudent(self, records):
    total, count = defaultdict(int), defaultdict(int)
    for record in records:
        name, grade = record.rsplit(": ", 1)
        total[name] += int(grade)
        count[name] += 1
    return max(total, key=lambda n: total[n] / count[n])</code></pre>
<p><code>rsplit</code> from the right with a limit of 1 keeps a name with
spaces whole. The float key is safe here: two different averages of at most
20,000 grades differ by far more than float rounding. The reference compares
<code>total[a] * count[b]</code> with <code>total[b] * count[a]</code>
instead, which is exact for any input.</p>

<h3>Complexity</h3>
<p>O(n) time over the records and O(s) space for s students.</p>

<h3>Common traps</h3>
<ul>
  <li>Picking the largest total instead of the largest average.</li>
  <li>Integer division in a language that has it, which turns 4.5 into 4 and makes two averages look tied.</li>
  <li>Splitting on a single space, which breaks <code>"Mary Ann: 4"</code> into three parts.</li>
  <li>For every record, scanning all the records for the same name: O(n<sup>2</sup>), slow on the largest case.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Return the top k students.</strong> Sort the names by average, or keep a heap of size k.</li>
  <li><strong>Ignore malformed lines.</strong> Validate with a regular expression such as <code>^([A-Za-z ]+): ([1-5])$</code> and skip what does not match.</li>
  <li><strong>The log does not fit in memory.</strong> The sums and counts do, because they grow with the number of students, not records. Stream the file.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./ziprecruiter-highest-average-grade.tests.json').then((module) => module.default as TestCase[]),
}
