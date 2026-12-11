import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './twosigma-balanced-splits.leetcode.json'
import referenceJavaScript from './twosigma-balanced-splits.reference.js?raw'
import referencePython from './twosigma-balanced-splits.reference.py?raw'
import starterJavaScript from './twosigma-balanced-splits.starter.js?raw'
import starterPython from './twosigma-balanced-splits.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given a string <code>s</code> made of the characters
<code>(</code>, <code>)</code>, <code>[</code>, <code>]</code> and
<code>?</code>. A <code>?</code> is a wildcard: you may replace it with any
one of the four bracket characters.</p>
<p>A string of brackets is <strong>balanced</strong> when every bracket is
matched with one of its own kind and the pairs are properly nested.
<code>()</code>, <code>[]</code> and <code>[()]</code> are balanced.
<code>(]</code>, <code>([)]</code> and <code>]</code> are not.</p>
<p>Cut <code>s</code> once into a left part and a right part. Both parts must
be non-empty, and together they are the whole string. A cut is
<strong>good</strong> when each part, on its own, can be made balanced in two
steps:</p>
<ol>
  <li>replace each of its wildcards with a bracket of your choice, then</li>
  <li>rearrange its characters in any order.</li>
</ol>
<p>The two parts are handled separately, so a wildcard in the left part and a
wildcard in the right part may become different brackets.</p>
<p>Implement <code>countBalancedSplits(s)</code> as a method of the provided
<code>Solution</code> class (a top-level function in JavaScript). Return the
number of good cuts.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>4 &lt;= s.length &lt;= 10<sup>5</sup></code></li>
  <li><code>s</code> contains only <code>(</code>, <code>)</code>, <code>[</code>, <code>]</code> and <code>?</code>.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case has 100,000 characters and a 2
second limit, so counting the brackets of both parts again for every cut is
too slow. What do you need to know about a part to decide it, and can you
carry that along as the cut moves one character to the right?</p>
`

const source = `
<p><a href="https://www.fastprep.io/problems/two-sigma-balanced-split-string-with-wildcards" target="_blank" rel="noreferrer">FastPrep</a>
lists Balanced Split String with Wildcards as a Two Sigma online assessment
question with 2 reports, the last in August 2026. It gives no level for the
candidates. FastPrep rebuilt the statement from a screenshot that it
describes as blurry and cut off after the constraints.
<a href="https://quantvault.org/two-sigma-online-assessment.html" target="_blank" rel="noreferrer">QuantVault</a>
files the same task under a refresh of the software engineering assessment:
a fixed pair of questions on HackerRank, 75 minutes, in use since November
2025. It names the second question of the pair as Count Analogous Arrays and
cites no candidate for either. No report found names an intern.</p>
<p>The task, the function name and the limits here follow FastPrep's page:
the five characters, one cut into two non-empty parts, wildcards replaced
freely, each part allowed to be rearranged, and a length from 4 to
10<sup>5</sup>. The wording and the examples are this site's own.</p>
`

export const twosigmaBalancedSplits: Problem = {
  slug: 'twosigma-balanced-splits',
  title: 'Balanced Splits with Wildcards',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['twosigma'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Strings', 'Counting', 'Prefix sums'],
  oopFocus: [
    'Notice which rule a "may be rearranged" clause switches off',
    'Reduce a part to three numbers and one parity check',
    'Keep running counts so the right part comes from a subtraction',
  ],
  summary:
    'Count the cuts of a bracket string with wildcards where both parts can be rearranged into balanced strings. Rearranging removes nesting, so each part is decided by its counts, and one pass of running totals answers every cut.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [],
  hints: [
    'A part may be rearranged, so the order of its characters does not matter. Which property of a balanced string survives when order is thrown away?',
    'Without wildcards, a part can be rearranged into a balanced string exactly when it has as many "(" as ")" and as many "[" as "]". Then "()()...[][]..." is one arrangement that works.',
    'With wildcards: each missing bracket costs one wildcard. If the part has 3 more "(" than ")" and 1 more "]" than "[", it needs at least 4 wildcards.',
    'Wildcards left over must be used too, and they can only be spent in pairs such as "()". If the part has even length, the leftover count is always even. If it has odd length, nothing works.',
    'So a part is fine when its length is even and |open round - close round| + |open square - close square| is at most its wildcard count. Walk the cut from left to right, keep the three running numbers for the left part, and subtract them from the totals for the right part.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Rearranged how?</strong> Any order at all, each part on its own. This is the clause that changes the problem: nesting stops mattering.</li>
  <li><strong>Must every wildcard be replaced?</strong> Yes. A wildcard cannot be dropped, so a part of odd length can never be balanced.</li>
  <li><strong>Do the two parts share choices?</strong> No. Each wildcard belongs to one part and is chosen for that part.</li>
  <li><strong>How many cuts are there?</strong> <code>s.length - 1</code>, one between each pair of neighbours.</li>
</ul>

<h3>What makes one part work</h3>
<p>Once a part may be reordered, a set of brackets can be balanced exactly
when the number of <code>(</code> equals the number of <code>)</code> and
the number of <code>[</code> equals the number of <code>]</code>. If the
counts match, write all the round pairs and then all the square pairs. If
they do not match, some bracket has no partner in any order.</p>
<p>Let <code>roundGap</code> be the count of <code>(</code> minus the count
of <code>)</code>, and <code>squareGap</code> the same for square brackets.
Closing the gaps costs <code>|roundGap| + |squareGap|</code> wildcards. The
wildcards left after that must also become brackets, and they can only do so
as whole pairs.</p>
<p>The parity takes care of itself. The length of the part has the same
parity as <code>|roundGap| + |squareGap| + wild</code>, so when the length is
even, the leftover <code>wild - |roundGap| - |squareGap|</code> is even
too. That gives the whole test:</p>
<pre><code>length is even  and  |roundGap| + |squareGap| &lt;= wild</code></pre>

<h3>Every cut in one pass</h3>
<pre><code>ROUND = {'(': 1, ')': -1}
SQUARE = {'[': 1, ']': -1}

def countBalancedSplits(self, s):
    if len(s) % 2:
        return 0
    allRound = s.count('(') - s.count(')')
    allSquare = s.count('[') - s.count(']')
    allWild = s.count('?')
    r = q = w = splits = 0
    for i in range(len(s) - 1):
        r += ROUND.get(s[i], 0)
        q += SQUARE.get(s[i], 0)
        w += s[i] == '?'
        if i % 2 == 1:                      # left part has even length
            left = abs(r) + abs(q) &lt;= w
            right = abs(allRound - r) + abs(allSquare - q) &lt;= allWild - w
            splits += left and right
    return splits</code></pre>
<p>If the whole string has odd length, one of the two parts is odd for every
cut, so the answer is 0 at once. Otherwise only cuts that leave an even left
part can work, and the right part is then even as well.</p>

<h3>Complexity</h3>
<ul>
  <li>Time: O(n). Each cut is decided from six numbers.</li>
  <li>Space: O(1) beyond the input.</li>
  <li>Recounting both parts for every cut: O(n<sup>2</sup>), about 10<sup>10</sup> character reads at the limit.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Running a stack to check nesting. The parts may be rearranged, so <code>)(</code> is fine and a stack rejects it.</li>
  <li>Checking only that the wildcards cover the gaps and forgetting the length. <code>(??</code> covers its gap and still cannot be balanced.</li>
  <li>Using one net count for all brackets. <code>(]</code> has a net of zero and is not balanced: the two kinds are counted apart.</li>
  <li>Counting the cut before the first character or after the last one. Both parts must be non-empty.</li>
  <li>Trying the four replacements for every wildcard. That is 4<sup>k</sup> strings for k wildcards.</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>No rearranging.</strong> Each part must then be balanced as written. With one bracket kind that is the two pass range check of LeetCode 678. With two kinds and wildcards it becomes an interval DP, and it no longer fits 10<sup>5</sup> characters.</li>
  <li><strong>Three parts.</strong> The same test per part. Fix the middle part's ends with two indices, or count prefix states in a map to stay under O(n<sup>2</sup>).</li>
  <li><strong>A third bracket kind.</strong> One more gap in the sum. Nothing else changes.</li>
  <li><strong>Return one valid replacement.</strong> Spend wildcards on the gaps first, then emit the rest as <code>()</code> pairs.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./twosigma-balanced-splits.tests.json').then((module) => module.default as TestCase[]),
}
