import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './servicenow-sliding-window.leetcode.json'
import referenceJavaScript from './servicenow-sliding-window.reference.js?raw'
import referencePython from './servicenow-sliding-window.reference.py?raw'
import starterJavaScript from './servicenow-sliding-window.starter.js?raw'
import starterPython from './servicenow-sliding-window.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Both levels are about <strong>windows</strong>: runs of consecutive
elements of a string or an array, with nothing skipped in between.</p>
<p>Implement the following methods in the provided <code>Solution</code> class
(top-level functions in JavaScript). Each level adds one method.</p>
`

const source = `
<p>Both levels come from
<a href="https://prachub.com/companies/servicenow" target="_blank" rel="noreferrer">PracHub's ServiceNow question bank</a>,
but neither one is a ServiceNow report. PracHub files each question under
another company and only lists ServiceNow under "also asked at".</p>
<ul>
  <li>Level 1 is
  <a href="https://prachub.com/coding-questions/longest-single-letter-substring-after-at-most-k-letter-replacements" target="_blank" rel="noreferrer">Longest Single-Letter Substring After at Most k Letter Replacements</a>.
  Its report is from a Microsoft Software Engineer onsite (an SDE 2 loop),
  added on September 6, 2026. The full question is paywalled. The free
  overview gives only the task: uppercase letters, at most k single letter
  changes, and the longest stretch that can become one repeated letter. That
  is the well-known LeetCode 424, Longest Repeating Character Replacement, so
  this level uses LeetCode 424's function name and limits.</li>
  <li>Level 2 is
  <a href="https://prachub.com/interview-questions/count-contiguous-subarrays-with-exactly-k-distinct-values" target="_blank" rel="noreferrer">Count Contiguous Subarrays with Exactly K Distinct Values</a>,
  from a Google Software Engineer report added on June 21, 2026, with the
  round listed only as "Other". It is LeetCode 992, Subarrays with K Different Integers, with
  the same function name and limits.</li>
</ul>
<p>Neither page gives a level or a location. Pairing the two as one problem
is this site's choice, since both are sliding windows. The examples and
hidden cases are this site's own.</p>
`

export const servicenowSlidingWindow: Problem = {
  slug: 'servicenow-sliding-window',
  title: 'Longest Run After k Replacements, Then Exactly k Distinct',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['servicenow'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Sliding window', 'Two pointers', 'Hashing', 'Strings'],
  oopFocus: [
    'Describe a valid window with one number you can update in O(1) as either end moves',
    'Turn an "exactly k" count into the difference of two "at most" counts',
    'Move each end of the window only forward, so every element enters and leaves once',
  ],
  summary:
    'Find the longest substring that at most k letter changes can turn into one repeated letter, then count the subarrays that hold exactly k different values.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Longest run after k changes',
      goal: 'A window that only slides forward',
      description: 'The longest substring that k changes can turn into one letter.',
      statement: `
<p>You are given a string <code>s</code> of uppercase English letters and an
integer <code>k</code>. You may change at most <code>k</code> characters of
<code>s</code>. Each change turns one character into any uppercase letter.</p>
<p>Implement <code>characterReplacement(s, k)</code>. Return the length of
the longest substring that can be made of one letter repeated, using at most
<code>k</code> changes.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= s.length &lt;= 10<sup>5</sup></code></li>
  <li><code>s</code> holds only uppercase English letters.</li>
  <li><code>0 &lt;= k &lt;= s.length</code></li>
</ul>
<p><strong>Follow-up:</strong> trying every substring is O(n<sup>2</sup>),
and hidden cases have 50,000 letters. Can you do it in one pass, in O(n)
time?</p>
`,
    },
    {
      level: 2,
      minutes: 25,
      title: 'Exactly k distinct',
      goal: 'Count windows with exactly k values in linear time',
      description: 'Count the subarrays that hold exactly k different values.',
      statement: `
<p>You are given an integer array <code>nums</code> and an integer
<code>k</code>. A <strong>subarray</strong> is a non-empty run of consecutive
elements of <code>nums</code>.</p>
<p>Implement <code>subarraysWithKDistinct(nums, k)</code>. Return how many
subarrays hold exactly <code>k</code> different values. Subarrays are counted
by position: two subarrays at different positions both count, even when they
hold the same values.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= nums.length &lt;= 2 * 10<sup>4</sup></code></li>
  <li><code>1 &lt;= nums[i], k &lt;= nums.length</code></li>
</ul>
<p><strong>Follow-up:</strong> the level 1 window looks for one longest
window, but here every qualifying window counts, and a window with exactly k
values can often lose its first element and still qualify. Checking every
subarray is O(n<sup>2</sup>), and hidden cases have 20,000 values. Can you
count them in O(n) time?</p>
`,
    },
  ],
  hints: [
    'Level 1: a window can become one letter when its length minus the count of its most common letter is at most k. Those other letters are the ones you change.',
    'Grow the window one letter at a time on the right and keep a count per letter. When the window needs more than k changes, move its left end forward.',
    'The window never has to shrink. Keep the highest count of one letter seen so far, and when the window is too costly, slide both ends by one. Its length at the end is the answer.',
    'Level 2: "exactly k" is hard to hold in one window, but "at most k" is easy. For each right end, move left until the window holds at most k values. Then every start from left to right works, which is right - left + 1 subarrays.',
    'Subarrays with exactly k values = (at most k) - (at most k - 1). Run the same helper twice.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Level 1: must all k changes be used?</strong> No, at most k. A string that is already one letter needs none.</li>
  <li><strong>Can a change pick any letter?</strong> Yes, so the letter to keep is whichever one is most common in the window.</li>
  <li><strong>Level 2: what makes two subarrays different?</strong> Their positions. <code>[1, 1]</code> holds the subarray <code>[1]</code> twice, and both count.</li>
  <li><strong>How big?</strong> Up to 10<sup>5</sup> letters and 2 &times; 10<sup>4</sup> values, so anything quadratic is out. Say the brute force, then go linear.</li>
</ul>

<h3>Level 1: a window that never shrinks</h3>
<p>A window can become one letter when the letters that are not its most
common one number at most k, so <code>length - most_common &lt;= k</code>.
Grow the window on the right. When it needs more than k changes, move the
left end one step.</p>
<pre><code>def characterReplacement(self, s, k):
    counts, best, left = {}, 0, 0
    for right, letter in enumerate(s):
        counts[letter] = counts.get(letter, 0) + 1
        best = max(best, counts[letter])
        if right - left + 1 - best &gt; k:
            counts[s[left]] -= 1
            left += 1
    return len(s) - left</code></pre>
<p>Two things here look wrong and are not. <code>best</code> is never
lowered when a letter leaves the window, and the window never shrinks: when
it is too costly it slides by one. Both are safe because only the longest
window matters. The window grows to a new length only when
<code>best + k</code> allows it, and <code>best</code> copies of one letter
really did fit in some earlier window that was no longer. Stretch that window
to the new length and it still needs at most k changes, so the new length is
real. When the window cannot grow, sliding keeps the length already reached.
Its length at the end is the answer.</p>
<p>If that argument feels shaky in the room, there is a safe version: for
each of the 26 letters, slide a window that holds at most k other letters.
That is O(26n), still linear, and easy to prove.</p>

<h3>Level 2: exactly k is at most k minus at most k - 1</h3>
<p>Counting windows with exactly k values head on is awkward. A window that
holds k values can often lose its first element and still hold k, so each
right end has a whole range of good starts, not one. "At most k" has a
single left edge: for each right end, push <code>left</code> forward only
until the window holds at most k values. Then every start from
<code>left</code> to <code>right</code> works, which is
<code>right - left + 1</code> subarrays.</p>
<pre><code>def subarraysWithKDistinct(self, nums, k):
    return self.atMost(nums, k) - self.atMost(nums, k - 1)

def atMost(self, nums, k):
    counts, left, total = {}, 0, 0
    for right, value in enumerate(nums):
        counts[value] = counts.get(value, 0) + 1
        while len(counts) &gt; k:
            counts[nums[left]] -= 1
            if counts[nums[left]] == 0:
                del counts[nums[left]]
            left += 1
        total += right - left + 1
    return total</code></pre>
<p>A subarray with exactly k values is counted by the first call and not by
the second. One with fewer values is counted by both and cancels out. Deleting
a key when its count reaches 0 matters: <code>len(counts)</code> is the
number of distinct values only when no zero counts are left behind. For
k = 1 the second call runs with k = 0, and the loop returns 0 for it, as it
should.</p>
<p>The same count in one pass keeps two left ends: the first start with at
most k values and the first start with fewer than k. The good starts for
this right end are the ones between them.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(n) time, O(1) space (at most 26 counts).</li>
  <li>Level 2: O(n) time over two passes, O(n) space for the counts in the worst case.</li>
  <li>The brute force for either level is O(n<sup>2</sup>): 5 &times; 10<sup>9</sup> steps for 10<sup>5</sup> letters.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Level 1: fixing the target letter once, as the most common letter of the whole string. The best window may be built around a different letter.</li>
  <li>Level 1: rescanning all 26 counts every step and calling it O(n) without saying O(26n).</li>
  <li>Level 2: keeping one window with exactly k values and counting one subarray per right end. That misses every later start that also works.</li>
  <li>Level 2: leaving zero counts in the map, so its size overcounts the distinct values.</li>
  <li>Level 2: keeping the window's values in a set. A set cannot tell you when the last copy of a value leaves, so it needs counts.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Longest substring with at most k distinct characters</strong> (LeetCode 340): the level 2 helper, kept for its longest window instead of counted.</li>
  <li><strong>Max consecutive ones III</strong> (LeetCode 1004): level 1 with two symbols, where only one of them may be changed.</li>
  <li><strong>Count subarrays with exactly k odd numbers</strong> (LeetCode 1248): the same at-most trick.</li>
  <li><strong>Any characters, not just A to Z</strong>: level 1 keeps a dict instead of 26 slots, and nothing else changes.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./servicenow-sliding-window.tests.json').then((module) => module.default as TestCase[]),
}
