import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './ziprecruiter-max-fish-caught.leetcode.json'
import referenceJavaScript from './ziprecruiter-max-fish-caught.reference.js?raw'
import referencePython from './ziprecruiter-max-fish-caught.reference.py?raw'
import starterJavaScript from './ziprecruiter-max-fish-caught.starter.js?raw'
import starterPython from './ziprecruiter-max-fish-caught.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given the sizes of fish in a lake and the sizes of your baits.
Find the most fish you can catch. This is shaped like LeetCode 455 (Assign
Cookies), except every bait can be used up to three times.</p>
<p>Implement it as a method of the provided <code>Solution</code> class
(a top-level function in JavaScript).</p>
`

const source = `
<p>The 1point3acres problem list for ZipRecruiter has
<a href="https://www.1point3acres.com/interview/problems/ziprecruiter-caught-fish" target="_blank" rel="noreferrer">Maximum Fish Caught</a>,
the one problem on the
<a href="https://www.1point3acres.com/interview/problems/company/ziprecruiter" target="_blank" rel="noreferrer">list</a>
whose employment type field holds the value 1point3acres uses for
internships on its threads, so it is most likely an intern question. The
listing summarises the rules: a bait has to be strictly smaller than the
fish, each bait works up to three times, and each fish is caught at most
once. It gives no date, no round and no limits, so the statement here is
reconstructed from that summary, and the samples and limits are this
problem's own.</p>
<p>Other ZipRecruiter intern reports on the same site, a
<a href="https://www.1point3acres.com/interview/thread/1090069" target="_blank" rel="noreferrer">2025 summer internship OA</a>
(October 2024) and a
<a href="https://www.1point3acres.com/interview/thread/1020357" target="_blank" rel="noreferrer">2023 intern OA</a>
with four coding questions, have public summaries only, so it is not known
which assessment this one came from.</p>
`

export const ziprecruiterMaxFishCaught: Problem = {
  slug: 'ziprecruiter-max-fish-caught',
  title: 'Maximum Fish Caught',
  difficulty: 'Easy',
  budgetMinutes: 20,
  companies: ['ziprecruiter'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Greedy', 'Sorting', 'Two pointers'],
  oopFocus: [
    'Sort both lists, then walk them with two pointers',
    'Spend the smallest resource that works, save the big ones',
    'Track the remaining uses of one bait instead of copying it three times',
  ],
  summary:
    'Catch as many fish as possible when a bait has to be strictly smaller than the fish and every bait can be used three times.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 20,
      title: 'Bait and catch',
      goal: 'Sort, then give each fish the smallest bait that still works',
      description: 'The most fish a set of reusable baits can catch.',
      statement: `
<p><code>fish[i]</code> is the size of a fish in the lake, and
<code>baits[j]</code> is the size of a bait.</p>
<p>Implement <code>maxFishCaught(fish, baits)</code>. Return the largest
number of fish you can catch.</p>
<ul>
  <li>A bait can catch a fish only if the bait is strictly smaller than the fish. A bait of size 4 cannot catch a fish of size 4.</li>
  <li>Each bait can be used up to 3 times, on 3 different fish.</li>
  <li>Each fish can be caught at most once.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= fish.length &lt;= 10<sup>5</sup></code></li>
  <li><code>0 &lt;= baits.length &lt;= 10<sup>5</sup></code></li>
  <li><code>1 &lt;= fish[i], baits[j] &lt;= 10<sup>9</sup></code>. Sizes may repeat.</li>
</ul>
<p><strong>Follow-up:</strong> hidden cases have 15,000 fish and 5,000 baits
with a time limit. Can you solve it in O(n log n + m log m) time?</p>
`,
    },
  ],
  hints: [
    'Sort both lists. Small fish can only be caught by small baits, and a small bait is the one you can spend most freely.',
    'Walk the fish from smallest to largest. Look at the smallest bait that still has a use left.',
    'If that bait is smaller than the fish, use it: one more catch and one fewer use. When its uses run out, move to the next bait.',
    'If it is not smaller, no bait left is smaller either, because it is the smallest. Skip this fish; the bait may still fit a bigger one.',
    'Do not process the fish from largest to smallest with the smallest bait. That spends the small baits on big fish that a big bait could have caught.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Strictly smaller?</strong> Yes. A bait of the same size as the fish does not catch it. Off by one here changes the answer of almost every case.</li>
  <li><strong>Three uses per bait, or per bait size?</strong> Per bait. Two baits of size 1 give six uses.</li>
  <li><strong>Can there be no baits?</strong> Yes, and the answer is 0.</li>
  <li><strong>May I sort the input?</strong> Sort copies if the interviewer cares.</li>
</ul>

<h3>The greedy</h3>
<pre><code>def maxFishCaught(self, fish, baits):
    baits = sorted(baits)
    caught, bait, uses = 0, 0, 3
    for size in sorted(fish):
        if bait &lt; len(baits) and baits[bait] &lt; size:
            caught += 1
            uses -= 1
            if uses == 0:
                bait, uses = bait + 1, 3
    return caught</code></pre>
<p>Think of each bait as three copies of itself in sorted order; the
<code>uses</code> counter is that, without building the copies.</p>

<h3>Why it is optimal</h3>
<p>Take the smallest fish that any bait can catch, and the smallest bait
copy <code>b</code>. If some best answer catches this fish with a different
copy <code>c</code>, then <code>b &lt;= c</code>, so <code>b</code> also
catches it. If <code>b</code> is used on another fish in that answer, that
fish is at least as big as this one, so <code>c</code>, which is smaller
than this fish, catches it too. Swap the two and the count does not change.
So there is a best answer that matches this fish with <code>b</code>, and
the rest of the problem is the same question with one fish and one copy
fewer. That is the classic exchange argument from LeetCode 455.</p>
<p>A fish that even the smallest remaining copy does not fit can never be
caught, because every other copy is at least as big, so skipping it loses
nothing.</p>

<h3>Complexity</h3>
<p>O(n log n + m log m) for the two sorts and O(n + m) for the walk. O(n +
m) space for the sorted copies.</p>

<h3>Common traps</h3>
<ul>
  <li><code>&lt;=</code> instead of <code>&lt;</code>.</li>
  <li>Largest fish first with the smallest bait, which wastes small baits: fish <code>[10, 10, 10, 3, 3, 3]</code> and baits <code>[9, 2]</code> catch 6, not 3.</li>
  <li>Using each bait once, or an unlimited number of times.</li>
  <li>The default JavaScript <code>sort()</code>, which sorts numbers as strings, so 10 lands before 9.</li>
  <li>A nested loop that scans every bait for every fish, which times out on the large cases.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Each bait has its own number of uses.</strong> Start <code>uses</code> at that bait's count instead of 3. Nothing else changes.</li>
  <li><strong>Fish have values and you maximise the value caught.</strong> The greedy above no longer works. Go through the fish from most valuable down and give each the largest bait copy left that is still smaller than it, found with a sorted structure: O((n + m) log m). The largest, not the smallest, because the small baits fit every fish and are worth keeping.</li>
  <li><strong>Return which bait caught which fish.</strong> Record the pair inside the if.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./ziprecruiter-max-fish-caught.tests.json').then((module) => module.default as TestCase[]),
}
