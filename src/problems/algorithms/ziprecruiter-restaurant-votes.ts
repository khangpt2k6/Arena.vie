import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './ziprecruiter-restaurant-votes.leetcode.json'
import referenceJavaScript from './ziprecruiter-restaurant-votes.reference.js?raw'
import referencePython from './ziprecruiter-restaurant-votes.reference.py?raw'
import starterJavaScript from './ziprecruiter-restaurant-votes.starter.js?raw'
import starterPython from './ziprecruiter-restaurant-votes.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A team is picking where to eat. Every person hands in a ballot, a list of
restaurant names with their favourite first, and the ballots arrive as a 2D
array <code>votes</code>: one row per person. Each level changes how the
ballots are counted and adds one method to <code>class Solution</code> in
Python, or one function in JavaScript.</p>
<p>Rules that hold at every level:</p>
<ul>
  <li>Names are compared exactly. <code>"Thai"</code> and <code>"thai"</code> are two different restaurants.</li>
  <li>If the rows do not all have the same length, the ballots are malformed and the answer is an empty list.</li>
  <li>If there are no names at all (no rows, or only empty rows), the answer is an empty list.</li>
  <li>When a list of names is returned in alphabetical order, that means plain string comparison: <code>"Zaxby's"</code> sorts before <code>"chipotle"</code> because capitals come first.</li>
</ul>
`

const source = `
<p>A candidate posted a ZipRecruiter phone screen on
<a href="https://leetcode.com/discuss/post/7276108/ziprecruiter-phone-screening-by-daarkkni-ibls/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
on 15 October 2025. The task took a 2D array of restaurant names and asked
for the most frequent name, every tied name when there is a tie, and an
empty array when the rows differ in shape. The follow-up weighted each name
by its position in the row, highest for the first column. Level 1 is the
first part and level 2 the follow-up. The post does not say how tied names
are ordered; alphabetical order is this problem's choice, so ask in the real
round. The samples are this problem's own.</p>
<p>The same family shows up across ZipRecruiter screens. A 1point3acres
<a href="https://www.1point3acres.com/interview/thread/1152833" target="_blank" rel="noreferrer">software engineer phone screen</a>
(November 2025) describes a three part CodeSignal exercise on a voting
system, each part adding a condition. An
<a href="https://www.1point3acres.com/interview/thread/1118618" target="_blank" rel="noreferrer">internship technical phone screen</a>
(March 2025) on the same site was a 50 minute CodeSignal challenge with
requirements added in steps; only its summary is public, so it is not
certain it was this exact question. PracHub lists a
<a href="https://prachub.com/interview-questions/design-a-voting-counter-for-restaurants" target="_blank" rel="noreferrer">restaurant voting counter</a>
as a ZipRecruiter onsite question from February 2026, with a fixed tie-break
rule; its statement is locked. The
<a href="https://www.1point3acres.com/interview/company/ziprecruiter" target="_blank" rel="noreferrer">1point3acres ZipRecruiter page</a>
describes the coding screen as easy but long-winded, so speed and clean edge
cases count more than the algorithm.</p>
<p>Level 3, the full ranking with a first place tie-break, is not from a
report. It is a third condition of the kind the three part reports describe,
close in spirit to LeetCode 1366, Rank Teams by Votes.</p>
`

export const ziprecruiterRestaurantVotes: Problem = {
  slug: 'ziprecruiter-restaurant-votes',
  title: 'Most Voted Restaurants',
  difficulty: 'Easy',
  budgetMinutes: 30,
  companies: ['ziprecruiter'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Hash maps', 'Counting', 'Sorting', 'Arrays'],
  oopFocus: [
    'Validate the shape once, before any counting',
    'Count in one pass with a map, then read the leaders off it',
    'Write the tie-break as one sort key instead of nested if statements',
  ],
  summary:
    'A ZipRecruiter phone screen in three parts: the restaurant names that appear most often in a 2D array of ballots, then points by position, then a full ranking with a tie-break.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Most mentions',
      goal: 'Validate the shape, count every cell, return every leader',
      description: 'The names that appear most often across all ballots.',
      statement: `
<p>Every cell of <code>votes</code> is one vote for the restaurant it names.
Return every restaurant with the highest number of votes, in alphabetical
order. If one restaurant leads alone, the list holds just that name.</p>
<ul>
  <li>A ballot may name the same restaurant more than once. Every cell counts.</li>
  <li>If the rows do not all have the same length, return an empty list, even if the counting would have a clear winner.</li>
  <li>No rows, or rows with no names, also give an empty list.</li>
</ul>
<p>Write <code>mostVoted(votes)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= votes.length &lt;= 2000</code></li>
  <li><code>0 &lt;= votes[i].length &lt;= 100</code></li>
  <li>Names are 1 to 20 characters: ASCII letters, digits, spaces and apostrophes.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case has 12,000 votes over 1,500
names with a time limit. Counting one name at a time across the whole array
is O(names &times; cells). Can you count in one pass?</p>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'Points by position',
      goal: 'Weight each vote by where it sits on the ballot',
      description: 'A first choice is worth more than a last one.',
      statement: `
<p>Now the position on a ballot matters. In a ballot of <code>m</code>
names, the name in position <code>j</code> (counting from 0) earns
<code>m - j</code> points: the first name gets <code>m</code>, the last gets
1. Return every restaurant with the highest total of points, in alphabetical
order.</p>
<ul>
  <li>The rules for malformed and empty input are the same as level 1.</li>
  <li>A name listed twice on one ballot earns the points of both positions.</li>
  <li>The leader on points does not have to be the leader on votes.</li>
</ul>
<p>Write <code>mostPoints(votes)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong> the same as level 1.</p>
`,
    },
    {
      level: 3,
      minutes: 10,
      title: 'Full ranking',
      goal: 'One sort with a three part key',
      description: 'Rank every restaurant, with a tie-break that always decides.',
      statement: `
<p>Return every restaurant that appears on any ballot, best first. Order them
by:</p>
<ol>
  <li>total points, counted the way level 2 counts them, highest first;</li>
  <li>then the number of ballots that put the restaurant in position 0, most first;</li>
  <li>then alphabetical order.</li>
</ol>
<p>The rules for malformed and empty input are the same as level 1.</p>
<p>Write <code>rankRestaurants(votes)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong> the same as level 1. A hidden case ranks
1,200 names with a time limit.</p>
`,
    },
  ],
  hints: [
    'Level 1: check the shape first. Compare every row length with the length of row 0; one mismatch means the answer is an empty list.',
    'Count with a hash map from name to votes in one pass over every cell. Then find the largest count and keep every name that has it.',
    'Sort the winners before returning them. A map iterates in insertion order, which is first appearance, not alphabetical order.',
    'Level 2: the only change is what one cell adds. In a row of length m, the cell at index j adds m - j instead of 1.',
    'Level 3: keep a second map of how many ballots put each name first. Then sort the names with a key of (minus points, minus first places, name).',
    'In JavaScript, a comparator that returns a - b for numbers and then falls through to a string comparison with || reads the same as the three line rule in the statement.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What does a tie return?</strong> Every tied name. Ask how they are ordered; here it is alphabetical. The original post's tie example fits both alphabetical and first appearance order, which is exactly why you ask.</li>
  <li><strong>What is "not the same shape"?</strong> Rows of different lengths. Check it before counting, because a ragged array returns <code>[]</code> even when one name clearly leads.</li>
  <li><strong>Empty input?</strong> No rows, or rows with nothing in them, return <code>[]</code>. Code that calls <code>max</code> on an empty map crashes here.</li>
  <li><strong>Case and spaces?</strong> Names are compared exactly. If the interviewer wants <code>"Thai"</code> and <code>"thai"</code> merged, normalise before counting.</li>
</ul>

<h3>Level 1: one map, one pass</h3>
<pre><code>def mostVoted(self, votes):
    if any(len(row) != len(votes[0]) for row in votes):
        return []
    counts = Counter(name for row in votes for name in row)
    if not counts:
        return []
    best = max(counts.values())
    return sorted(name for name, c in counts.items() if c == best)</code></pre>
<p>O(cells) to count and O(d log d) to sort the winners, for d distinct
names. The shape check is O(rows). <code>any</code> on an empty list is
false, so no rows falls through to the empty map check.</p>

<h3>Level 2: change what a cell is worth</h3>
<pre><code>points = defaultdict(int)
for row in votes:
    for j, name in enumerate(row):
        points[name] += len(row) - j</code></pre>
<p>Everything else is level 1. Pull the "leaders of a score map" step into
one helper and both levels call it. Since every row has the same length
after the check, <code>len(row)</code> is the same number for every row; the
code still reads better written per row.</p>

<h3>Level 3: the tie-break as a sort key</h3>
<pre><code>firsts = Counter(row[0] for row in votes if row)
return sorted(points, key=lambda n: (-points[n], -firsts[n], n))</code></pre>
<p>Negating the two numbers turns "highest first" into ascending order, so
one ascending sort handles all three rules. A <code>Counter</code> returns 0
for a name it has never seen, which is what a restaurant with no first place
votes needs. In JavaScript, use <code>(firsts.get(n) || 0)</code>.</p>

<h3>Complexity</h3>
<ul>
  <li>Levels 1 and 2: O(cells + d log d) time, O(d) space.</li>
  <li>Level 3: the same, with the sort over all d names.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Returning the first name with the top count instead of all of them.</li>
  <li>Checking only rows 0 and 1 against each other, which misses a short row 5.</li>
  <li>Counting with <code>row.count(name)</code> for every name, which is O(d &times; cells) and times out on the big case.</li>
  <li>The default JavaScript <code>sort()</code> on numbers. On strings it is fine; on points it sorts <code>10</code> before <code>9</code>.</li>
  <li>Level 2: giving the first position <code>m - 1</code> points and the last 0, an off by one that changes winners.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Weights passed in.</strong> A list <code>weights[j]</code> for each column replaces <code>m - j</code>; nothing else changes.</li>
  <li><strong>Votes arrive one at a time.</strong> Keep the map and the current leader. With only additions, a new leader can only be the name just voted for, so each vote is O(1). With retractions you need a sorted structure or a heap with lazy deletion.</li>
  <li><strong>Top k instead of the top one.</strong> Sort the counts, or keep a heap of size k: O(d log k).</li>
  <li><strong>Ranked choice.</strong> Drop the last place restaurant and recount until one has a majority, which is instant runoff voting.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./ziprecruiter-restaurant-votes.tests.json').then((module) => module.default as TestCase[]),
}
