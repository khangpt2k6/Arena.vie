import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './morganstanley-quick-easies.leetcode.json'
import referenceJavaScript from './morganstanley-quick-easies.reference.js?raw'
import referencePython from './morganstanley-quick-easies.reference.py?raw'
import starterJavaScript from './morganstanley-quick-easies.starter.js?raw'
import starterPython from './morganstanley-quick-easies.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Three short, unrelated questions, the way one Superday interview packs
several easy problems into 40 minutes. Aim to finish each in under ten
minutes and to say its complexity out loud. Implement the following methods
in the provided <code>Solution</code> class (top-level functions in
JavaScript). Each level adds one method.</p>
`

const source = `
<p>US Technology Summer Analyst Superdays are short. A New York review on
<a href="https://www.glassdoor.com/Interview/Morgan-Stanley-Interview-E2282-RVW93834670.htm" target="_blank" rel="noreferrer">Glassdoor</a>
(December 2024) describes one 40 minute interview with two tech leads:
three LeetCode easy problems and two behavioral questions. A Los Angeles
candidate
(<a href="https://www.glassdoor.com/Interview/Morgan-Stanley-Interview-E2282-RVW100634678.htm" target="_blank" rel="noreferrer">Glassdoor</a>,
November 2024) had behavioral questions, one LeetCode easy on HackerRank,
then questions about current projects, and a verbal offer the same day.</p>
<p>The three questions here each have a report or list entry behind them.
First Unique Character (LeetCode 387) is in Morgan Stanley's all-time list
in the
<a href="https://github.com/liquidslr/leetcode-company-wise-problems" target="_blank" rel="noreferrer">liquidslr scrape</a>
and was in a Hong Kong analyst HackerRank OA in January 2023
(<a href="https://leetcode.com/discuss/post/3065367/" target="_blank" rel="noreferrer">LeetCode Discuss</a>).
Happy Number (LeetCode 202) was the coding question of a 30 minute
Summer Technology Analyst interview in Montreal
(<a href="https://www.glassdoor.com/Interview/Morgan-Stanley-Interview-E2282-RVW92988173.htm" target="_blank" rel="noreferrer">Glassdoor</a>,
November 2024). Minimum Absolute Difference (LeetCode 1200) appears in a
Los Angeles review from October 2025 that was readable only as a search
summary. The statements and the examples here are this version's own.</p>
`

export const morganstanleyQuickEasies: Problem = {
  slug: 'morganstanley-quick-easies',
  title: 'Three Superday Easies',
  difficulty: 'Easy',
  budgetMinutes: 25,
  companies: ['morganstanley'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Hash map', 'Strings', 'Sorting', 'Two pointers'],
  oopFocus: [
    'Count first, then scan: two passes beat one clever pass',
    'Spot a cycle with Floyd fast and slow pointers',
    'Sort so the answer is always between neighbours',
  ],
  summary:
    'Three LeetCode easies in the time of one Superday slot: the first unique character (387), happy numbers (202), and every pair with the minimum gap (1200).',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 5,
      title: 'First unique character',
      goal: 'Count every letter, then scan once more',
      description: 'LeetCode 387: the first letter that appears once.',
      statement: `
<p>Implement <code>firstUniqChar(s)</code>. Return the index of the first
character of <code>s</code> that appears exactly once in it, or
<code>-1</code> if every character repeats.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>s</code> has 1 to 10<sup>5</sup> characters, all lowercase English letters.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case has 30,001 letters with the
only unique one at the end. Can you do it in O(n)?</p>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'Happy number',
      goal: 'Reach 1 or loop: detect the loop',
      description: 'LeetCode 202: does the digit-square sequence reach 1?',
      statement: `
<p>Start from a positive integer <code>n</code> and repeatedly replace it
with the sum of the squares of its digits. For example, 47 becomes
4<sup>2</sup> + 7<sup>2</sup> = 65. A number is <strong>happy</strong> if
this process reaches 1.</p>
<p>Implement <code>isHappy(n)</code>. Return <code>true</code> if
<code>n</code> is happy and <code>false</code> otherwise.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>n</code> is from 1 to 2<sup>31</sup> - 1.</li>
</ul>
<p><strong>Follow-up:</strong> can you do it with O(1) extra space, without
a set of seen numbers?</p>
`,
    },
    {
      level: 3,
      minutes: 10,
      title: 'Minimum absolute difference',
      goal: 'Sort, then only neighbours can be closest',
      description: 'LeetCode 1200: every pair with the smallest gap.',
      statement: `
<p>You are given an array <code>arr</code> of distinct integers.
Implement <code>minimumAbsDifference(arr)</code>. Find the smallest
absolute difference between any two entries, and return every pair
<code>[a, b]</code> with <code>a &lt; b</code> whose difference is that
smallest value.</p>
<ul>
  <li>List the pairs in ascending order of <code>a</code>.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>arr</code> has 2 to 10<sup>5</sup> entries, all distinct.</li>
  <li>Every entry is between -10<sup>6</sup> and 10<sup>6</sup>.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case has 15,000 entries, so
comparing every pair is too slow. Can you do it in O(n log n)?</p>
`,
    },
  ],
  hints: [
    'Level 1: one pass to count each letter, a second pass to find the first letter whose count is 1.',
    'Level 2: the sequence can only reach 1 or come back to a number it has seen. A set of seen numbers detects that.',
    'For O(1) space, run a slow pointer one step at a time and a fast pointer two steps at a time. If there is a loop they meet; if not, the fast one reaches 1.',
    'Level 3: after sorting, the closest pair must be two neighbours. One pass finds the smallest gap, a second collects the neighbours with that gap.',
  ],
  editorial: `
<h3>Level 1: count, then scan</h3>
<p>Counting while scanning cannot work in one pass, because a letter that
looks unique may repeat later. So count every letter first, then scan the
string again and return the first index whose letter has count 1.</p>
<pre><code>def firstUniqChar(self, s):
    counts = Counter(s)
    for i, ch in enumerate(s):
        if counts[ch] == 1:
            return i
    return -1</code></pre>
<p>O(n) time, and O(1) space since there are only 26 letters. Calling
<code>s.count(ch)</code> inside the loop looks shorter but is
O(n<sup>2</sup>).</p>

<h3>Level 2: a loop or 1</h3>
<p>Why must the process end at 1 or loop? A number with d digits maps to
at most 81 * d, which is smaller than the number once it has four or more
digits. So the sequence drops below 1000 quickly and stays among finitely
many values, so it must repeat. The question is only whether 1 is in the
repeating part (1 maps to itself).</p>
<pre><code>def isHappy(self, n):
    def step(x):
        total = 0
        while x:
            x, d = divmod(x, 10)
            total += d * d
        return total
    slow, fast = n, step(n)
    while fast != 1 and slow != fast:
        slow = step(slow)
        fast = step(step(fast))
    return fast == 1</code></pre>
<p>A set of seen numbers is just as correct and easier to say out loud.
Mention Floyd as the follow-up: it is the same idea as finding a cycle in
a linked list.</p>

<h3>Level 3: sort, then neighbours</h3>
<p>For sorted values a &lt; b &lt; c, the gap c - a is bigger than both
b - a and c - b. So the smallest gap is always between neighbours in sorted
order, and every pair with that gap is a pair of neighbours.</p>
<pre><code>def minimumAbsDifference(self, arr):
    a = sorted(arr)
    gap = min(y - x for x, y in zip(a, a[1:]))
    return [[x, y] for x, y in zip(a, a[1:]) if y - x == gap]</code></pre>
<p>O(n log n) for the sort and O(n) for the two passes.</p>

<h3>Common traps</h3>
<ul>
  <li>Level 1: returning the unique letter instead of its index, or returning the index of the first letter that is unique so far.</li>
  <li>Level 2: looping until the number repeats without a set or a second pointer, which never stops for 4.</li>
  <li>Level 3: in JavaScript, <code>sort()</code> without a comparator sorts numbers as strings, so -2 lands after -10.</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>A stream of letters.</strong> First unique character so far after each letter: a count map plus a queue of candidates, popping from the front while the front repeats.</li>
  <li><strong>Unicode, or uppercase too.</strong> The count array becomes a hash map.</li>
  <li><strong>Values are already sorted.</strong> Level 3 is then one pass with no sort.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./morganstanley-quick-easies.tests.json').then((module) => module.default as TestCase[]),
}
