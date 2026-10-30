import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './intuit-palindrome-cost.leetcode.json'
import referenceJavaScript from './intuit-palindrome-cost.reference.js?raw'
import referencePython from './intuit-palindrome-cost.reference.py?raw'
import starterJavaScript from './intuit-palindrome-cost.starter.js?raw'
import starterPython from './intuit-palindrome-cost.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given a string <code>s</code> of lowercase letters.</p>
<p>A string is <strong>palindrome-like</strong> if its letters can be
rearranged into a palindrome. <code>"aabb"</code> is palindrome-like because
it rearranges into <code>"abba"</code>. <code>"ab"</code> is not.</p>
<p>The <strong>cost</strong> of a string is the smallest number of
characters you must change (each one into any other letter) to make it
palindrome-like. <code>"ab"</code> costs 1: change the <code>b</code> to an
<code>a</code> to get <code>"aa"</code>.</p>
<p>Implement <code>palindromeCostSum(s)</code>. Return the sum of the costs
of all substrings of <code>s</code>.</p>
<ul>
  <li>A substring is a contiguous, non-empty slice.</li>
  <li>Substrings at different positions count separately, even if they spell the same thing: <code>"aa"</code> has three substrings, <code>"a"</code>, <code>"a"</code> and <code>"aa"</code>.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= s.length &lt;= 10<sup>5</sup></code></li>
  <li><code>s</code> holds lowercase English letters only.</li>
  <li>The answer can pass 2<sup>31</sup>, so return it as a 64 bit integer. It stays below 2<sup>53</sup>, so a JavaScript number holds it exactly.</li>
</ul>
<p><strong>Follow-up:</strong> there are about 5 &middot; 10<sup>9</sup>
substrings when <code>s</code> has 10<sup>5</sup> letters, so any answer that
visits them one by one runs out of time. Hidden cases have 60,000 letters.
Can you do it in O(26 &middot; n)?</p>
`

const source = `
<p>An Intuit Software Engineer 1 candidate
<a href="https://leetcode.com/discuss/post/7568926/intuit-swe-1-oa-experience-by-ganesh_87-hyfs/" target="_blank" rel="noreferrer">wrote on LeetCode</a>
on 10 February 2026 that the online assessment had three parts: one DSA
question, one SQL question (joins, GROUP BY and HAVING) and one Bash
question (sum the integers held in an array of strings). For the DSA part
they linked a Codeforces blog,
<a href="https://codeforces.com/blog/entry/138509" target="_blank" rel="noreferrer">"Difficult Problem with palindromes"</a>,
as the exact problem. They solved SQL and Bash and passed 8 of 15 DSA cases,
which is what an O(n<sup>2</sup>) answer does on long inputs.</p>
<p>The Codeforces blog describes the same task: the cost to make a string
rearrangeable into a palindrome, summed over all substrings, for strings up
to 10<sup>5</sup> letters, with <code>"abca"</code> as its example. The
statement and samples here are ours. The blog's example is a hidden case,
and its total of 6 is our count, because the blog's list of substring costs
repeats a few lines.</p>
<p>PracHub lists the same question as
<a href="https://prachub.com/interview-questions/sum-palindrome-change-costs-over-all-substrings" target="_blank" rel="noreferrer">"Sum palindrome-change costs over all substrings"</a>,
an Intuit Software Engineer online assessment dated 13 October 2025, again
next to a SQL part and a Bash part. Its version uses a DNA string over
A, C, G and T, at most a few thousand characters long. Those are full time
(new grad level) reports, not intern ones. The 1point3acres Intuit page
lists four more US new grad OAs from November 2025 to March 2026 with the
same 90 minute DSA, SQL and Bash shape, but their bodies are behind a login,
so their DSA questions are not confirmed to be this one.</p>
`

export const intuitPalindromeCost: Problem = {
  slug: 'intuit-palindrome-cost',
  title: 'Palindrome Cost of Every Substring',
  difficulty: 'Hard',
  budgetMinutes: 45,
  companies: ['intuit'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Strings', 'Prefix sums', 'Counting', 'Bit parity'],
  oopFocus: [
    'Reduce the cost of one string to a count of letters with an odd frequency',
    'Count pairs of prefixes instead of enumerating substrings',
    'Use the link between the number of odd letters and the length to drop the floor',
  ],
  summary:
    'Sum, over every substring, the fewest letter changes that let it be rearranged into a palindrome, in linear time on 100,000 letters.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [],
  hints: [
    'Start with one string. A string can be rearranged into a palindrome when at most one letter appears an odd number of times. If odd letters appear an odd number of times, each change can pair up two of them, so the cost is floor(odd / 2).',
    'An O(n^2) answer: fix the start, extend the end one letter at a time, and keep the count of odd letters as you go (one letter flips its parity per step). That is fine for a few thousand letters and too slow for 10^5.',
    'odd and the length of the substring always have the same parity, because the counts add up to the length. So floor(odd / 2) = (odd - length % 2) / 2.',
    'That splits the answer into two sums you can count separately: the sum of odd over all substrings, and the number of substrings with odd length.',
    'The sum of odd over all substrings is, letter by letter, the number of substrings holding that letter an odd number of times. Substring s[i:j] holds letter c an odd number of times exactly when the prefix parity of c differs at i and at j.',
    'For each letter, count the prefix lengths p in 0..n where its parity is 1. Call that ones. The substrings where the parity differs at the two ends number ones * (n + 1 - ones).',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Do repeated substrings count twice?</strong> Yes. Every pair of positions <code>i &lt;= j</code> is its own substring.</li>
  <li><strong>What is a change?</strong> Replacing one character with any other letter. No inserts and no deletes.</li>
  <li><strong>How big is the answer?</strong> Up to about 3 &middot; 10<sup>10</sup> for 10<sup>5</sup> letters, past a 32 bit int.</li>
  <li><strong>How long is the string?</strong> The DNA version of this question promises a few thousand letters, where O(n<sup>2</sup>) is fine. The Codeforces version says 10<sup>5</sup>, where it is not. Ask.</li>
</ul>

<h3>The cost of one string</h3>
<p>A palindrome pairs letters from the two ends, so every letter needs an
even count except at most one in the middle. Let <code>odd</code> be the
number of letters with an odd count. One change turns one odd letter into
another odd letter, which makes both counts even. So the cost is
<code>floor(odd / 2)</code>: <code>"abc"</code> has odd = 3 and costs 1
(<code>"abc"</code> to <code>"aba"</code>).</p>

<h3>O(n<sup>2</sup>): extend the end, track odd</h3>
<pre><code>def palindromeCostSum(self, s):
    total = 0
    for i in range(len(s)):
        count = [0] * 26
        odd = 0
        for j in range(i, len(s)):
            c = ord(s[j]) - 97
            count[c] += 1
            odd += 1 if count[c] % 2 else -1
            total += odd // 2
    return total</code></pre>
<p>Correct, and it passes the DNA version. On 10<sup>5</sup> letters it is
5 &middot; 10<sup>9</sup> steps, which is the 8 of 15 cases in the report.</p>

<h3>O(26 &middot; n): count prefixes, not substrings</h3>
<p>Two facts carry the whole solution.</p>
<ol>
  <li><code>odd</code> and the length have the same parity, because the
  counts add up to the length. So <code>floor(odd / 2) = (odd - length % 2) / 2</code>,
  and the answer is (sum of <code>odd</code> over all substrings minus the
  number of odd length substrings) / 2.</li>
  <li>The sum of <code>odd</code> over all substrings counts pairs
  (substring, letter) where the letter is odd in the substring. Turn it
  around: for each letter, count the substrings where it is odd.
  <code>s[i:j]</code> holds letter <code>c</code> an odd number of times
  exactly when the parity of <code>c</code> in the prefix of length
  <code>i</code> differs from its parity in the prefix of length
  <code>j</code>.</li>
</ol>
<p>So for each letter, count <code>ones</code>, the prefix lengths in
<code>0..n</code> where its parity is 1. Every pair with one parity 1 and
one parity 0 is a substring where the letter is odd:
<code>ones * (n + 1 - ones)</code>. The odd length substrings are the pairs
of prefix lengths with different parity: <code>(n / 2 + 1) * ((n + 1) / 2)</code>
in integer division.</p>
<pre><code>def palindromeCostSum(self, s):
    n = len(s)
    parity = [0] * 26
    ones = [0] * 26
    for ch in s:
        parity[ord(ch) - 97] ^= 1
        for c in range(26):
            ones[c] += parity[c]
    odd_total = sum(k * (n + 1 - k) for k in ones)
    odd_length = (n // 2 + 1) * ((n + 1) // 2)
    return (odd_total - odd_length) // 2</code></pre>
<p>The reference does the same count in O(n): a letter's parity is 1
between its 1st and 2nd occurrence, its 3rd and 4th, and so on, so
<code>ones</code> is a sum of gaps between its own positions.</p>
<p>Check on <code>"abcb"</code>: a has parities 0,1,1,1,1 over prefix
lengths 0..4, so 4 &middot; 1 = 4; b has 0,0,1,1,0, 2 &middot; 3 = 6; c has
0,0,0,1,1, 6. The sum is 16. Odd length substrings: 3 &middot; 2 = 6.
(16 - 6) / 2 = 5.</p>

<h3>The DNA version</h3>
<p>With only four letters there are 16 parity masks. Keep how many prefixes
had each mask so far. A new prefix with mask <code>m</code> adds
<code>cnt[x] * floor(popcount(m ^ x) / 2)</code> for each of the 16 masks
<code>x</code>. That is O(16 &middot; n) and needs no parity argument, but it
does not scale to 26 letters (2<sup>26</sup> masks). Say both if you have
time: it shows you know why the trick above is needed.</p>

<h3>Complexity</h3>
<ul>
  <li>Time O(26 &middot; n), or O(n) when each letter walks its own positions.</li>
  <li>Space O(26), or O(n) for the position lists.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Cost = <code>odd - 1</code> or <code>odd</code>. One change fixes two odd letters, so it is <code>floor(odd / 2)</code>.</li>
  <li>A 32 bit accumulator in Java or C++. The answer passes 2<sup>31</sup> long before n = 10<sup>5</sup>.</li>
  <li>Counting distinct substrings instead of positions.</li>
  <li>Prefix lengths run from 0 to n, which is n + 1 values. Leaving out the empty prefix drops every substring that starts at index 0.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Count the palindrome-like substrings</strong> (LeetCode 1915, Number of Wonderful Substrings, uses 10 letters): count prefixes per mask and look up the same mask and the 10 masks one bit away.</li>
  <li><strong>The longest palindrome-like substring</strong> (LeetCode 1542 for digits): store the first index of each mask instead of a count.</li>
  <li><strong>Queries on ranges</strong> (LeetCode 1177): prefix parity per letter answers each query in O(26).</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./intuit-palindrome-cost.tests.json').then((module) => module.default as TestCase[]),
}
