import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './morganstanley-best-team.leetcode.json'
import referenceJavaScript from './morganstanley-best-team.reference.js?raw'
import referencePython from './morganstanley-best-team.reference.py?raw'
import starterJavaScript from './morganstanley-best-team.starter.js?raw'
import starterPython from './morganstanley-best-team.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Two questions from the longest increasing subsequence family. Implement
the following methods in the provided <code>Solution</code> class
(top-level functions in JavaScript). Each level adds one method.</p>
`

const source = `
<p>These two are second and fifth on Morgan Stanley's all-time list in the
<a href="https://github.com/liquidslr/leetcode-company-wise-problems" target="_blank" rel="noreferrer">liquidslr scrape of LeetCode's company tags</a>
(updated 21 October 2026): Best Team With No Conflicts (LeetCode 1626) and
Longest Valid Obstacle Course at Each Position (LeetCode 1964). No dated
interview report names either one, so they most likely come from the online
assessment, which Morgan Stanley runs on HackerRank in some regions and on
SHL in India. Treat this as OA practice rather than a known Superday
question.</p>
<p>Level 1 is the O(n<sup>2</sup>) DP an interviewer expects you to reach.
Level 2 needs the O(n log n) version of the same idea. The statements and
the examples here are this version's own.</p>
`

export const morganstanleyBestTeam: Problem = {
  slug: 'morganstanley-best-team',
  title: 'Best Team, Then Obstacle Courses',
  difficulty: 'Medium',
  budgetMinutes: 45,
  companies: ['morganstanley'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Dynamic programming', 'Sorting', 'Binary search'],
  oopFocus: [
    'Sort on one key so a two-key rule becomes a one-key rule',
    'Recognise a longest increasing subsequence in disguise',
    'Replace the inner loop with binary search over the best tails',
  ],
  summary:
    'Pick the highest scoring team with no conflicts between ages and scores (LeetCode 1626), then the longest non-decreasing course ending at every position in O(n log n) (LeetCode 1964).',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 25,
      title: 'Best team with no conflicts',
      goal: 'Sort by age, then it is a weighted non-decreasing subsequence',
      description: 'LeetCode 1626: the highest scoring team with no conflicts.',
      statement: `
<p>You pick a team from <code>n</code> players. Player <code>i</code> has
score <code>scores[i]</code> and age <code>ages[i]</code>. A team's score is
the sum of its players' scores.</p>
<p>Two players <strong>conflict</strong> when the younger one has a
strictly higher score than the older one. Players of the same age never
conflict.</p>
<p>Implement <code>bestTeamScore(scores, ages)</code>. Return the highest
score of a team in which no two players conflict.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>There are 1 to 1000 players, and <code>scores</code> and <code>ages</code> have the same length.</li>
  <li>Every score is from 1 to 10<sup>6</sup>, and every age from 1 to 1000.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case has 1,000 players. Checking
every subset is far too slow. Can you do it in O(n<sup>2</sup>)?</p>
`,
    },
    {
      level: 2,
      minutes: 20,
      title: 'Longest course at every position',
      goal: 'Smallest tail per length, found by binary search',
      description: 'LeetCode 1964: the longest non-decreasing course ending at each index.',
      statement: `
<p>You are given the heights of a row of obstacles, <code>obstacles</code>.
A <strong>course</strong> ending at index <code>i</code> is a subsequence of
<code>obstacles[0..i]</code> that includes <code>obstacles[i]</code> as its
last element and in which every height is at least the one before it.</p>
<p>Implement <code>longestObstacleCourseAtEachPosition(obstacles)</code>.
Return an array whose entry <code>i</code> is the length of the longest
course ending at index <code>i</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>There are 1 to 10<sup>5</sup> obstacles.</li>
  <li>Every height is from 1 to 10<sup>7</sup>.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case has 30,000 obstacles and a 1
second limit, so the O(n<sup>2</sup>) DP from level 1 is too slow. Can you
do it in O(n log n)?</p>
`,
    },
  ],
  hints: [
    'Level 1: sort the players by age, breaking ties by score. Now when is a team conflict free?',
    'After that sort, a team has no conflict exactly when its scores never go down from left to right. So you want the non-decreasing subsequence with the largest sum.',
    'best[i] = scores[i] + the largest best[j] over j < i with scores[j] <= scores[i]. The answer is the largest best[i].',
    'Level 2: keep tails, where tails[k] is the smallest height that can end a course of length k + 1. The list is always sorted.',
    'For a new height h, its course length is one more than the number of tails that are at most h: bisect_right. Then put h at that position in tails, appending if it is past the end.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Do players of the same age conflict?</strong> Never, whatever their scores.</li>
  <li><strong>Is an equal score a conflict?</strong> No. Only a strictly higher score for the younger player.</li>
  <li><strong>In level 2, may two equal heights follow each other?</strong> Yes, the course only must not go down. That is the difference between bisect_right and bisect_left.</li>
</ul>

<h3>Level 1: sort, then a weighted LIS</h3>
<p>The conflict rule involves two keys, age and score. Sorting by age
(then by score) removes one of them: walking the sorted list, every later
player is at least as old. A team is conflict free exactly when its scores
never go down along that order. Sorting ties by score matters here, because
then two players of the same age also appear in non-decreasing score order,
and the rule "scores never go down" lets them both in, as it should.</p>
<pre><code>def bestTeamScore(self, scores, ages):
    players = sorted(zip(ages, scores))
    best = [0] * len(players)
    for i, (_, s) in enumerate(players):
        best[i] = s
        for j in range(i):
            if players[j][1] &lt;= s:
                best[i] = max(best[i], best[j] + s)
    return max(best)</code></pre>
<p>O(n<sup>2</sup>) time and O(n) space, which is fine for 1,000
players. For much larger inputs, replace the inner loop with a Fenwick tree
over compressed scores that answers "largest best[j] with score at most s"
in O(log n).</p>

<h3>Level 2: patience sorting at every prefix</h3>
<p>Here every element needs its own answer, and n is too big for
O(n<sup>2</sup>). Keep <code>tails</code>, where <code>tails[k]</code> is
the smallest height that ends some course of length <code>k + 1</code> seen
so far. It is sorted: a course of length k + 2 contains a course of length
k + 1 ending at a height no larger.</p>
<p>For a new height <code>h</code>, every course whose tail is at most
<code>h</code> can be extended by it. The longest such course has length
<code>bisect_right(tails, h)</code>, so the course ending here is one
longer. Then <code>h</code> becomes the new tail for that length, since it
is no larger than the old one.</p>
<pre><code>def longestObstacleCourseAtEachPosition(self, obstacles):
    tails, answer = [], []
    for h in obstacles:
        k = bisect_right(tails, h)
        if k == len(tails):
            tails.append(h)
        else:
            tails[k] = h
        answer.append(k + 1)
    return answer</code></pre>
<p>O(n log n) time and O(n) space.</p>

<h3>Common traps</h3>
<ul>
  <li>Level 1: sorting by age only. Two players of the same age in the order (9, 3) then look like a drop in score and block each other.</li>
  <li>Level 1: sorting by score and checking ages instead works too, but then ties must be broken by age, and it is easy to get the direction wrong.</li>
  <li>Level 2: <code>bisect_left</code> finds strictly increasing courses, so <code>[3, 3, 3]</code> gives <code>[1, 1, 1]</code> instead of <code>[1, 2, 3]</code>.</li>
  <li>Level 2: returning <code>len(tails)</code> at each step. That is the longest course so far, not the longest ending at this index.</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>Plain LIS length.</strong> The same tails list with bisect_left, and the answer is its final length (LeetCode 300).</li>
  <li><strong>Return the team, not its score.</strong> Store the j that gave each best[i] and walk back from the best end.</li>
  <li><strong>Russian dolls.</strong> Two keys that both must strictly increase: sort by width ascending and height descending, then LIS on heights (LeetCode 354).</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () => import('./morganstanley-best-team.tests.json').then((module) => module.default as TestCase[]),
}
